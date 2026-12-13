package com.cfs.BMS.service;

import com.cfs.BMS.dto.*;
import com.cfs.BMS.entity.*;
import com.cfs.BMS.repository.GroupMemberRepository;
import com.cfs.BMS.repository.GroupMessageRepository;
import com.cfs.BMS.repository.WatchGroupRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class GroupMessageService {
    private final WatchGroupRepository watchGroupRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final GroupMessageRepository groupMessageRepository;

    @Transactional(readOnly = true)
    public WatchGroupStateResponse state(String groupCode, Long userId) {
        WatchGroup group = getGroup(groupCode);
        requireMember(group.getId(), userId);
        List<GroupMemberResponse> members = groupMemberRepository.findByGroupIdOrderByJoinedAtAsc(group.getId())
                .stream().map(member -> new GroupMemberResponse(member.getUser().getId(), member.getUser().getName(),
                        member.getRole().name(), member.getRsvpStatus().name(), splitSeats(member.getSelectedSeats()))).toList();
        List<GroupMessageResponse> messages = new java.util.ArrayList<>(groupMessageRepository
                .findTop100ByGroupIdOrderByIdDesc(group.getId()).stream().map(this::toResponse).toList());
        Collections.reverse(messages);
        return new WatchGroupStateResponse(toGroupResponse(group), members, messages);
    }

    @Transactional(readOnly = true)
    public List<GroupMessageResponse> messages(String groupCode, Long userId, Long afterId) {
        WatchGroup group = getGroup(groupCode);
        requireMember(group.getId(), userId);
        List<GroupMessage> messages = afterId == null || afterId < 0
                ? groupMessageRepository.findTop100ByGroupIdOrderByIdDesc(group.getId())
                : groupMessageRepository.findByGroupIdAndIdGreaterThanOrderByIdAsc(group.getId(), afterId);
        if (afterId == null || afterId < 0) Collections.reverse(messages);
        return messages.stream().map(this::toResponse).toList();
    }

    @Transactional
    public GroupMessageResponse send(String groupCode, SendGroupMessageRequest request) {
        if (request == null || request.userId() == null || request.content() == null
                || request.content().isBlank() || request.content().trim().length() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Message must contain 1 to 1000 characters.");
        }
        WatchGroup group = getGroup(groupCode);
        requireMember(group.getId(), request.userId());
        GroupMember member = groupMemberRepository.findByGroupIdOrderByJoinedAtAsc(group.getId()).stream()
                .filter(row -> row.getUser().getId().equals(request.userId())).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Join this Watch Party to chat."));
        GroupMessage message = new GroupMessage();
        message.setGroup(group);
        message.setSender(member.getUser());
        message.setSenderName(member.getUser().getName());
        message.setMessageType(GroupMessageType.CHAT);
        message.setContent(request.content().trim());
        return toResponse(groupMessageRepository.save(message));
    }

    @Transactional
    public void postSystemMessage(WatchGroup group, String content) {
        GroupMessage message = new GroupMessage();
        message.setGroup(group);
        message.setSenderName("Tixify");
        message.setMessageType(GroupMessageType.SYSTEM);
        message.setContent(content);
        groupMessageRepository.save(message);
    }

    private WatchGroup getGroup(String groupCode) {
        String code = groupCode == null ? "" : groupCode.trim().toUpperCase(java.util.Locale.ROOT);
        return watchGroupRepository.findByGroupCode(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Watch Party was not found."));
    }

    private void requireMember(Long groupId, Long userId) {
        if (userId == null || !groupMemberRepository.existsByGroupIdAndUserId(groupId, userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Join this Watch Party to view its discussion.");
        }
    }

    private GroupMessageResponse toResponse(GroupMessage message) {
        return new GroupMessageResponse(message.getId(), message.getSender() == null ? null : message.getSender().getId(),
                message.getSenderName(), message.getMessageType().name(), message.getContent(), message.getTimestamp());
    }

    private WatchGroupResponse toGroupResponse(WatchGroup group) {
        Show show = group.getShow();
        return new WatchGroupResponse(group.getId(), group.getGroupCode(), group.getGroupName(),
                group.getMovie().getId(), group.getMovie().getTitle(), show.getId(),
                show.getScreen().getTheater().getName(), show.getShowDate(), show.getStartTime(), show.getTicketPrice(),
                group.getCreatedBy().getId(), group.getCreatedBy().getName(), group.getStatus().name(),
                group.getCreatedAt());
    }

    private List<String> splitSeats(String seats) {
        if (seats == null || seats.isBlank()) return List.of();
        return java.util.Arrays.stream(seats.split(",")).map(String::trim).filter(value -> !value.isBlank()).toList();
    }
}
