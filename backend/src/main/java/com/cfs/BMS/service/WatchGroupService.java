package com.cfs.BMS.service;

import com.cfs.BMS.dto.CreateWatchGroupRequest;
import com.cfs.BMS.dto.JoinWatchGroupRequest;
import com.cfs.BMS.dto.WatchGroupResponse;
import com.cfs.BMS.entity.*;
import com.cfs.BMS.repository.GroupMemberRepository;
import com.cfs.BMS.repository.ShowRepository;
import com.cfs.BMS.repository.UserRepository;
import com.cfs.BMS.repository.WatchGroupRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class WatchGroupService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String GROUP_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final WatchGroupRepository watchGroupRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final UserRepository userRepository;
    private final ShowRepository showRepository;
    private final GroupMessageService groupMessageService;

    @Transactional
    public WatchGroupResponse create(CreateWatchGroupRequest request) {
        if (request == null || request.userId() == null || request.movieId() == null || request.showId() == null
                || request.groupName() == null || request.groupName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Host, movie, show, and group name are required.");
        }
        String groupName = request.groupName().trim();
        if (groupName.length() > 80) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Group name must be 80 characters or fewer.");
        }

        User host = userRepository.findById(request.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Host account was not found."));
        Show show = showRepository.findById(request.showId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Show was not found."));
        if (!show.getMovie().getId().equals(request.movieId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The selected show does not belong to this movie.");
        }

        WatchGroup group = new WatchGroup();
        group.setGroupCode(generateGroupCode());
        group.setGroupName(groupName);
        group.setMovie(show.getMovie());
        group.setShow(show);
        group.setCreatedBy(host);
        group.setStatus(WatchGroupStatus.PLANNING);
        group = watchGroupRepository.save(group);

        GroupMember hostMember = new GroupMember();
        hostMember.setGroup(group);
        hostMember.setUser(host);
        hostMember.setRole(GroupMemberRole.HOST);
        hostMember.setRsvpStatus(GroupRsvpStatus.GOING);
        groupMemberRepository.save(hostMember);
        return toResponse(group);
    }

    @Transactional(readOnly = true)
    public WatchGroupResponse getByCode(String code, Long userId) {
        String normalizedCode = code == null ? "" : code.trim().toUpperCase(Locale.ROOT);
        WatchGroup group = watchGroupRepository.findByGroupCode(normalizedCode)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Watch Party was not found."));
        if (userId == null || !groupMemberRepository.existsByGroupIdAndUserId(group.getId(), userId))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Watch Party was not found.");
        return toResponse(group);
    }

    @Transactional
    public WatchGroupResponse join(String groupCode, JoinWatchGroupRequest request) {
        if (request == null || request.userId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User ID is required.");
        }
        WatchGroup group = watchGroupRepository.findByGroupCode(groupCode == null ? "" : groupCode.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Watch Party was not found."));
        User user = userRepository.findById(request.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User was not found."));
        if (!groupMemberRepository.existsByGroupIdAndUserId(group.getId(), user.getId())) {
            GroupMember member = new GroupMember();
            member.setGroup(group);
            member.setUser(user);
            member.setRole(GroupMemberRole.MEMBER);
            member.setRsvpStatus(GroupRsvpStatus.GOING);
            groupMemberRepository.save(member);
            groupMessageService.postSystemMessage(group, user.getName() + " joined the Watch Party.");
        }
        return toResponse(group);
    }

    private String generateGroupCode() {
        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder codeBuilder = new StringBuilder("TXF-");
            for (int i = 0; i < 12; i++) codeBuilder.append(GROUP_CODE_ALPHABET.charAt(RANDOM.nextInt(GROUP_CODE_ALPHABET.length())));
            String code = codeBuilder.toString();
            if (!watchGroupRepository.existsByGroupCode(code)) return code;
        }
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Could not create a unique group code. Please try again.");
    }

    private WatchGroupResponse toResponse(WatchGroup group) {
        Show show = group.getShow();
        return new WatchGroupResponse(group.getId(), group.getGroupCode(), group.getGroupName(),
                group.getMovie().getId(), group.getMovie().getTitle(), show.getId(),
                show.getScreen().getTheater().getName(), show.getShowDate(), show.getStartTime(), show.getTicketPrice(),
                group.getCreatedBy().getId(), group.getCreatedBy().getName(), group.getStatus().name(),
                group.getCreatedAt());
    }
}
