package com.cfs.BMS.service;

import com.cfs.BMS.dto.CreateGroupPollRequest;
import com.cfs.BMS.dto.GroupPollOptionResponse;
import com.cfs.BMS.dto.GroupPollResponse;
import com.cfs.BMS.dto.VoteGroupPollRequest;
import com.cfs.BMS.entity.*;
import com.cfs.BMS.repository.GroupMemberRepository;
import com.cfs.BMS.repository.GroupPollOptionRepository;
import com.cfs.BMS.repository.GroupPollRepository;
import com.cfs.BMS.repository.GroupPollVoteRepository;
import com.cfs.BMS.repository.UserRepository;
import com.cfs.BMS.repository.WatchGroupRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class GroupPollService {
    private static final int MIN_OPTIONS = 2;
    private static final int MAX_OPTIONS = 6;

    private final WatchGroupRepository watchGroupRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final GroupPollRepository groupPollRepository;
    private final GroupPollOptionRepository optionRepository;
    private final GroupPollVoteRepository voteRepository;
    private final UserRepository userRepository;
    private final GroupMessageService groupMessageService;

    @Transactional
    public GroupPollResponse create(String groupCode, CreateGroupPollRequest request) {
        if (request == null || request.userId() == null || request.question() == null
                || request.question().isBlank() || request.question().trim().length() > 200
                || request.options() == null || request.options().size() < MIN_OPTIONS
                || request.options().size() > MAX_OPTIONS
                || request.options().stream().anyMatch(option -> option == null || option.isBlank() || option.trim().length() > 120)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Add a question and 2 to 6 options (each up to 120 characters)." );
        }
        List<String> labels = request.options().stream().map(String::trim).toList();
        if (labels.stream().map(label -> label.toLowerCase(Locale.ROOT)).distinct().count() != labels.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Poll options must be different.");
        }
        WatchGroup group = getGroup(groupCode);
        requireMember(group.getId(), request.userId());
        if (groupPollRepository.existsByGroupIdAndStatus(group.getId(), GroupPollStatus.OPEN)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Close the current poll before creating another one.");
        }

        User creator = userRepository.findById(request.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User was not found."));
        GroupPoll poll = new GroupPoll();
        poll.setGroup(group);
        poll.setCreatedBy(creator);
        poll.setQuestion(request.question().trim());
        poll.setStatus(GroupPollStatus.OPEN);
        poll = groupPollRepository.save(poll);
        for (String label : labels) {
            GroupPollOption option = new GroupPollOption();
            option.setPoll(poll);
            option.setLabel(label);
            optionRepository.save(option);
        }
        groupMessageService.postSystemMessage(group, creator.getName() + " started a group poll.");
        return toResponse(poll, request.userId());
    }

    @Transactional(readOnly = true)
    public List<GroupPollResponse> list(String groupCode, Long userId) {
        WatchGroup group = getGroup(groupCode);
        requireMember(group.getId(), userId);
        return groupPollRepository.findByGroupIdOrderByCreatedAtDesc(group.getId()).stream()
                .map(poll -> toResponse(poll, userId)).toList();
    }

    @Transactional
    public GroupPollResponse vote(String groupCode, Long pollId, VoteGroupPollRequest request) {
        if (request == null || request.userId() == null || request.optionId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User and poll option are required.");
        }
        WatchGroup group = getGroup(groupCode);
        requireMember(group.getId(), request.userId());
        GroupPoll poll = groupPollRepository.findByIdAndGroupId(pollId, group.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Poll was not found."));
        if (poll.getStatus() != GroupPollStatus.OPEN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This poll is closed." );
        }
        GroupPollOption option = optionRepository.findByIdAndPollId(request.optionId(), pollId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select an option from this poll."));
        GroupPollVote vote = voteRepository.findByPollIdAndUserId(pollId, request.userId()).orElseGet(GroupPollVote::new);
        vote.setPoll(poll);
        vote.setUser(userRepository.findById(request.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User was not found.")));
        vote.setOption(option);
        voteRepository.save(vote);
        return toResponse(poll, request.userId());
    }

    @Transactional
    public GroupPollResponse close(String groupCode, Long pollId, Long userId) {
        WatchGroup group = getGroup(groupCode);
        requireMember(group.getId(), userId);
        GroupPoll poll = groupPollRepository.findByIdAndGroupId(pollId, group.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Poll was not found."));
        boolean isHost = group.getCreatedBy().getId().equals(userId);
        boolean isCreator = poll.getCreatedBy().getId().equals(userId);
        if (!isHost && !isCreator) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the host or poll creator can close this poll.");
        }
        poll.setStatus(GroupPollStatus.CLOSED);
        return toResponse(groupPollRepository.save(poll), userId);
    }

    private GroupPollResponse toResponse(GroupPoll poll, Long userId) {
        List<GroupPollOption> options = optionRepository.findByPollIdOrderByIdAsc(poll.getId());
        List<GroupPollVote> votes = voteRepository.findByPollId(poll.getId());
        Long myOptionId = votes.stream().filter(vote -> vote.getUser().getId().equals(userId))
                .map(vote -> vote.getOption().getId()).findFirst().orElse(null);
        long totalVotes = votes.size();
        List<GroupPollOptionResponse> optionResponses = options.stream().map(option -> {
            long count = votes.stream().filter(vote -> vote.getOption().getId().equals(option.getId())).count();
            double percentage = totalVotes == 0 ? 0 : Math.round((count * 10000.0) / totalVotes) / 100.0;
            return new GroupPollOptionResponse(option.getId(), option.getLabel(), count, percentage);
        }).toList();
        return new GroupPollResponse(poll.getId(), poll.getQuestion(), poll.getStatus().name(),
                poll.getCreatedBy().getId(), myOptionId, totalVotes, optionResponses, poll.getCreatedAt());
    }

    private WatchGroup getGroup(String code) {
        String normalized = code == null ? "" : code.trim().toUpperCase(Locale.ROOT);
        return watchGroupRepository.findByGroupCode(normalized)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Watch Party was not found."));
    }

    private void requireMember(Long groupId, Long userId) {
        if (userId == null || !groupMemberRepository.existsByGroupIdAndUserId(groupId, userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Join this Watch Party to use its polls." );
        }
    }
}
