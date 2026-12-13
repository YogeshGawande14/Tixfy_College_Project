package com.cfs.BMS.controller;

import com.cfs.BMS.dto.CreateGroupInvitesRequest;
import com.cfs.BMS.dto.GroupInviteResponse;
import com.cfs.BMS.dto.RespondGroupInviteRequest;
import com.cfs.BMS.dto.GroupMessageResponse;
import com.cfs.BMS.dto.SendGroupMessageRequest;
import com.cfs.BMS.dto.WatchGroupStateResponse;
import com.cfs.BMS.dto.CreateGroupPollRequest;
import com.cfs.BMS.dto.GroupPollResponse;
import com.cfs.BMS.dto.VoteGroupPollRequest;
import com.cfs.BMS.service.GroupInviteService;
import com.cfs.BMS.service.GroupMessageService;
import com.cfs.BMS.service.GroupPollService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class GroupInviteController {
    private final GroupInviteService groupInviteService;
    private final GroupMessageService groupMessageService;
    private final GroupPollService groupPollService;

    @GetMapping("/api/users/search")
    public ResponseEntity<?> searchUsers(@RequestParam String query,
                                         @RequestParam(required = false) Long excludeUserId) {
        return ResponseEntity.ok(groupInviteService.searchUsers(query, excludeUserId));
    }

    @PostMapping("/api/groups/{groupId}/invite")
    public ResponseEntity<List<GroupInviteResponse>> invite(@PathVariable Long groupId,
                                                            @RequestBody CreateGroupInvitesRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(groupInviteService.invite(groupId, request));
    }

    @GetMapping("/api/invites/pending")
    public ResponseEntity<List<GroupInviteResponse>> pending(@RequestParam Long userId) {
        return ResponseEntity.ok(groupInviteService.pending(userId));
    }

    @PostMapping("/api/invites/{inviteId}/respond")
    public ResponseEntity<GroupInviteResponse> respond(@PathVariable Long inviteId,
                                                       @RequestBody RespondGroupInviteRequest request) {
        return ResponseEntity.ok(groupInviteService.respond(inviteId, request));
    }

    @GetMapping("/api/groups/{groupCode}/state")
    public ResponseEntity<WatchGroupStateResponse> state(@PathVariable String groupCode,
                                                         @RequestParam Long userId) {
        return ResponseEntity.ok(groupMessageService.state(groupCode, userId));
    }

    @GetMapping("/api/groups/{groupCode}/messages")
    public ResponseEntity<List<GroupMessageResponse>> messages(@PathVariable String groupCode,
                                                               @RequestParam Long userId,
                                                               @RequestParam(required = false) Long afterId) {
        return ResponseEntity.ok(groupMessageService.messages(groupCode, userId, afterId));
    }

    @PostMapping("/api/groups/{groupCode}/messages")
    public ResponseEntity<GroupMessageResponse> sendMessage(@PathVariable String groupCode,
                                                            @RequestBody SendGroupMessageRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(groupMessageService.send(groupCode, request));
    }

    @PostMapping("/api/groups/{groupCode}/polls")
    public ResponseEntity<GroupPollResponse> createPoll(@PathVariable String groupCode,
                                                        @RequestBody CreateGroupPollRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(groupPollService.create(groupCode, request));
    }

    @GetMapping("/api/groups/{groupCode}/polls")
    public ResponseEntity<List<GroupPollResponse>> polls(@PathVariable String groupCode,
                                                         @RequestParam Long userId) {
        return ResponseEntity.ok(groupPollService.list(groupCode, userId));
    }

    @PostMapping("/api/groups/{groupCode}/polls/{pollId}/vote")
    public ResponseEntity<GroupPollResponse> vote(@PathVariable String groupCode,
                                                  @PathVariable Long pollId,
                                                  @RequestBody VoteGroupPollRequest request) {
        return ResponseEntity.ok(groupPollService.vote(groupCode, pollId, request));
    }

    @PostMapping("/api/groups/{groupCode}/polls/{pollId}/close")
    public ResponseEntity<GroupPollResponse> closePoll(@PathVariable String groupCode,
                                                       @PathVariable Long pollId,
                                                       @RequestParam Long userId) {
        return ResponseEntity.ok(groupPollService.close(groupCode, pollId, userId));
    }
}
