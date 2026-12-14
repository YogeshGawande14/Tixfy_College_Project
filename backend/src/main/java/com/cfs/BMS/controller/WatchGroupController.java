package com.cfs.BMS.controller;

import com.cfs.BMS.dto.CreateWatchGroupRequest;
import com.cfs.BMS.dto.JoinWatchGroupRequest;
import com.cfs.BMS.dto.GroupRsvpRequest;
import com.cfs.BMS.dto.GroupMemberResponse;
import com.cfs.BMS.dto.WatchGroupResponse;
import com.cfs.BMS.service.GroupMemberService;
import com.cfs.BMS.service.WatchGroupService;
import com.cfs.BMS.config.PortalAuthInterceptor;
import com.cfs.BMS.security.PortalPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/groups")
@RequiredArgsConstructor
public class WatchGroupController {
    private final WatchGroupService watchGroupService;
    private final GroupMemberService groupMemberService;

    @PostMapping("/create")
    public ResponseEntity<WatchGroupResponse> create(@RequestBody CreateWatchGroupRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        CreateWatchGroupRequest owned = request == null ? null
                : new CreateWatchGroupRequest(principal.userId(), request.movieId(), request.showId(), request.groupName());
        return ResponseEntity.status(HttpStatus.CREATED).body(watchGroupService.create(owned));
    }

    @GetMapping("/{groupCode}")
    public ResponseEntity<WatchGroupResponse> getByCode(@PathVariable String groupCode,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(watchGroupService.getByCode(groupCode, principal.userId()));
    }

    @PostMapping("/join/{groupCode}")
    public ResponseEntity<WatchGroupResponse> join(@PathVariable String groupCode,
                                                   @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(watchGroupService.join(groupCode, new JoinWatchGroupRequest(principal.userId())));
    }

    @PostMapping("/{groupCode}/rsvp")
    public ResponseEntity<GroupMemberResponse> updateRsvp(@PathVariable String groupCode,
            @RequestBody GroupRsvpRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        GroupRsvpRequest owned = request == null ? null
                : new GroupRsvpRequest(principal.userId(), request.rsvpStatus(), request.selectedSeats());
        return ResponseEntity.ok(groupMemberService.updateRsvp(groupCode, owned));
    }
}
