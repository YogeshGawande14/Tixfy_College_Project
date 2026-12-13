package com.cfs.BMS.service;

import com.cfs.BMS.dto.CreateGroupInvitesRequest;
import com.cfs.BMS.dto.GroupInviteResponse;
import com.cfs.BMS.dto.RespondGroupInviteRequest;
import com.cfs.BMS.dto.UserSearchResult;
import com.cfs.BMS.entity.*;
import com.cfs.BMS.repository.GroupInviteRepository;
import com.cfs.BMS.repository.GroupMemberRepository;
import com.cfs.BMS.repository.UserRepository;
import com.cfs.BMS.repository.WatchGroupRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;

@Service
@RequiredArgsConstructor
public class GroupInviteService {
    private static final int MAX_INVITES = 20;

    private final UserRepository userRepository;
    private final WatchGroupRepository watchGroupRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final GroupInviteRepository groupInviteRepository;
    private final GroupMessageService groupMessageService;

    @Transactional(readOnly = true)
    public List<UserSearchResult> searchUsers(String query, Long excludeUserId) {
        String normalized = query == null ? "" : query.trim();
        if (normalized.length() < 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter at least 2 characters to search.");
        }
        return userRepository.searchForInvites(normalized, excludeUserId, PageRequest.of(0, 20)).stream()
                .map(user -> new UserSearchResult(user.getId(), user.getName()))
                .toList();
    }

    @Transactional
    public List<GroupInviteResponse> invite(Long groupId, CreateGroupInvitesRequest request) {
        if (request == null || request.senderUserId() == null || request.recipientUserIds() == null
                || request.recipientUserIds().isEmpty() || request.recipientUserIds().size() > MAX_INVITES
                || request.recipientUserIds().stream().anyMatch(id -> id == null)
                || new HashSet<>(request.recipientUserIds()).size() != request.recipientUserIds().size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose 1 to 20 different users to invite.");
        }
        WatchGroup group = watchGroupRepository.findById(groupId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Watch Party was not found."));
        if (!group.getCreatedBy().getId().equals(request.senderUserId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the Watch Party host can send invites.");
        }
        User sender = group.getCreatedBy();

        List<GroupInviteResponse> created = new ArrayList<>();
        for (Long recipientId : request.recipientUserIds()) {
            if (recipientId.equals(sender.getId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot invite yourself.");
            }
            if (groupMemberRepository.existsByGroupIdAndUserId(groupId, recipientId)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "One selected user is already in this group.");
            }
            if (groupInviteRepository.existsByGroupIdAndRecipientIdAndStatus(
                    groupId, recipientId, GroupInviteStatus.PENDING)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "One selected user already has a pending invite.");
            }
            User recipient = userRepository.findById(recipientId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "An invited user was not found."));
            GroupInvite invite = new GroupInvite();
            invite.setGroup(group);
            invite.setSender(sender);
            invite.setRecipient(recipient);
            invite.setStatus(GroupInviteStatus.PENDING);
            created.add(toResponse(groupInviteRepository.save(invite)));
        }
        return created;
    }

    @Transactional(readOnly = true)
    public List<GroupInviteResponse> pending(Long userId) {
        if (userId == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User ID is required.");
        if (!userRepository.existsById(userId)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User was not found.");
        return groupInviteRepository.findByRecipientIdAndStatusOrderByCreatedAtDesc(userId, GroupInviteStatus.PENDING)
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public GroupInviteResponse respond(Long inviteId, RespondGroupInviteRequest request) {
        if (request == null || request.userId() == null || request.response() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User ID and response are required.");
        }
        GroupInvite invite = groupInviteRepository.findById(inviteId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invite was not found."));
        if (!invite.getRecipient().getId().equals(request.userId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This invite belongs to another user.");
        }
        if (invite.getStatus() != GroupInviteStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This invite has already been answered.");
        }
        GroupInviteStatus response;
        try {
            response = GroupInviteStatus.valueOf(request.response().trim().toUpperCase());
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Response must be ACCEPTED or DECLINED.");
        }
        if (response == GroupInviteStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Response must be ACCEPTED or DECLINED.");
        }

        invite.setStatus(response);
        if (response == GroupInviteStatus.ACCEPTED
                && !groupMemberRepository.existsByGroupIdAndUserId(invite.getGroup().getId(), request.userId())) {
            GroupMember member = new GroupMember();
            member.setGroup(invite.getGroup());
            member.setUser(invite.getRecipient());
            member.setRole(GroupMemberRole.MEMBER);
            member.setRsvpStatus(GroupRsvpStatus.GOING);
            groupMemberRepository.save(member);
            groupMessageService.postSystemMessage(invite.getGroup(), invite.getRecipient().getName() + " joined the Watch Party.");
        }
        return toResponse(groupInviteRepository.save(invite));
    }

    private GroupInviteResponse toResponse(GroupInvite invite) {
        WatchGroup group = invite.getGroup();
        return new GroupInviteResponse(invite.getId(), group.getId(), group.getGroupCode(), group.getGroupName(),
                group.getMovie().getTitle(), invite.getSender().getId(), invite.getSender().getName(),
                invite.getRecipient().getId(), invite.getRecipient().getName(), invite.getStatus().name(),
                invite.getCreatedAt());
    }
}
