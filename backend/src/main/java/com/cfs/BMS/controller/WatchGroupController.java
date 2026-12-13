package com.cfs.BMS.controller;

import com.cfs.BMS.dto.CreateWatchGroupRequest;
import com.cfs.BMS.dto.JoinWatchGroupRequest;
import com.cfs.BMS.dto.GroupRsvpRequest;
import com.cfs.BMS.dto.GroupMemberResponse;
import com.cfs.BMS.dto.WatchGroupResponse;
import com.cfs.BMS.service.GroupMemberService;
import com.cfs.BMS.service.WatchGroupService;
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
    public ResponseEntity<WatchGroupResponse> create(@RequestBody CreateWatchGroupRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(watchGroupService.create(request));
    }

    @GetMapping("/{groupCode}")
    public ResponseEntity<WatchGroupResponse> getByCode(@PathVariable String groupCode) {
        return ResponseEntity.ok(watchGroupService.getByCode(groupCode));
    }

    @PostMapping("/join/{groupCode}")
    public ResponseEntity<WatchGroupResponse> join(@PathVariable String groupCode,
                                                   @RequestBody JoinWatchGroupRequest request) {
        return ResponseEntity.ok(watchGroupService.join(groupCode, request));
    }

    @PostMapping("/{groupCode}/rsvp")
    public ResponseEntity<GroupMemberResponse> updateRsvp(@PathVariable String groupCode,
                                                          @RequestBody GroupRsvpRequest request) {
        return ResponseEntity.ok(groupMemberService.updateRsvp(groupCode, request));
    }
}
