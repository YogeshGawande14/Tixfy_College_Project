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
import com.cfs.BMS.config.PortalAuthInterceptor;
import com.cfs.BMS.security.PortalPrincipal;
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
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(groupInviteService.searchUsers(query, principal.userId()));
    }

    @PostMapping("/api/groups/{groupId}/invite")
    public ResponseEntity<List<GroupInviteResponse>> invite(@PathVariable Long groupId,
            @RequestBody CreateGroupInvitesRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        CreateGroupInvitesRequest owned = request == null ? null
                : new CreateGroupInvitesRequest(principal.userId(), request.recipientUserIds());
        return ResponseEntity.status(HttpStatus.CREATED).body(groupInviteService.invite(groupId, owned));
    }

    @GetMapping("/api/invites/pending")
    public ResponseEntity<List<GroupInviteResponse>> pending(
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(groupInviteService.pending(principal.userId()));
    }

    @PostMapping("/api/invites/{inviteId}/respond")
    public ResponseEntity<GroupInviteResponse> respond(@PathVariable Long inviteId,
            @RequestBody RespondGroupInviteRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        RespondGroupInviteRequest owned = request == null ? null
                : new RespondGroupInviteRequest(principal.userId(), request.response());
        return ResponseEntity.ok(groupInviteService.respond(inviteId, owned));
    }

    @GetMapping("/api/groups/{groupCode}/state")
    public ResponseEntity<WatchGroupStateResponse> state(@PathVariable String groupCode,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(groupMessageService.state(groupCode, principal.userId()));
    }

    @GetMapping("/api/groups/{groupCode}/messages")
    public ResponseEntity<List<GroupMessageResponse>> messages(@PathVariable String groupCode,
                                                               @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal,
                                                               @RequestParam(required = false) Long afterId) {
        return ResponseEntity.ok(groupMessageService.messages(groupCode, principal.userId(), afterId));
    }

    @PostMapping("/api/groups/{groupCode}/messages")
    public ResponseEntity<GroupMessageResponse> sendMessage(@PathVariable String groupCode,
            @RequestBody SendGroupMessageRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        SendGroupMessageRequest owned = request == null ? null
                : new SendGroupMessageRequest(principal.userId(), request.content());
        return ResponseEntity.status(HttpStatus.CREATED).body(groupMessageService.send(groupCode, owned));
    }

    @PostMapping("/api/groups/{groupCode}/polls")
    public ResponseEntity<GroupPollResponse> createPoll(@PathVariable String groupCode,
            @RequestBody CreateGroupPollRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        CreateGroupPollRequest owned = request == null ? null
                : new CreateGroupPollRequest(principal.userId(), request.question(), request.options());
        return ResponseEntity.status(HttpStatus.CREATED).body(groupPollService.create(groupCode, owned));
    }

    @GetMapping("/api/groups/{groupCode}/polls")
    public ResponseEntity<List<GroupPollResponse>> polls(@PathVariable String groupCode,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(groupPollService.list(groupCode, principal.userId()));
    }

    @PostMapping("/api/groups/{groupCode}/polls/{pollId}/vote")
    public ResponseEntity<GroupPollResponse> vote(@PathVariable String groupCode,
                                                  @PathVariable Long pollId,
            @RequestBody VoteGroupPollRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        VoteGroupPollRequest owned = request == null ? null
                : new VoteGroupPollRequest(principal.userId(), request.optionId());
        return ResponseEntity.ok(groupPollService.vote(groupCode, pollId, owned));
    }

    @PostMapping("/api/groups/{groupCode}/polls/{pollId}/close")
    public ResponseEntity<GroupPollResponse> closePoll(@PathVariable String groupCode,
                                                       @PathVariable Long pollId,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(groupPollService.close(groupCode, pollId, principal.userId()));
    }
}
