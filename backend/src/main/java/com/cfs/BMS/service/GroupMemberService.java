package com.cfs.BMS.service;

import com.cfs.BMS.dto.GroupRsvpRequest;
import com.cfs.BMS.dto.GroupMemberResponse;
import com.cfs.BMS.entity.GroupMember;
import com.cfs.BMS.entity.GroupRsvpStatus;
import com.cfs.BMS.entity.WatchGroup;
import com.cfs.BMS.repository.GroupMemberRepository;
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
public class GroupMemberService {
    private final WatchGroupRepository watchGroupRepository;
    private final GroupMemberRepository groupMemberRepository;

    @Transactional
    public GroupMemberResponse updateRsvp(String groupCode, GroupRsvpRequest request) {
        if (request == null || request.userId() == null || request.rsvpStatus() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User ID and RSVP status are required.");
        }
        List<String> seats = request.selectedSeats() == null ? List.of() : request.selectedSeats().stream()
                .filter(seat -> seat != null).map(seat -> seat.trim().toUpperCase(Locale.ROOT)).filter(seat -> !seat.isBlank()).toList();
        if (seats.size() > 10 || seats.stream().anyMatch(seat -> seat.length() > 8)
                || new HashSet<>(seats).size() != seats.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose up to 10 different seat labels (8 characters max each)." );
        }
        GroupRsvpStatus status;
        try {
            status = GroupRsvpStatus.valueOf(request.rsvpStatus().trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "RSVP must be GOING, MAYBE, or DECLINED.");
        }
        if (status == GroupRsvpStatus.INVITED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "RSVP must be GOING, MAYBE, or DECLINED.");
        }
        WatchGroup group = watchGroupRepository.findByGroupCode(groupCode == null ? "" : groupCode.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Watch Party was not found."));
        GroupMember member = groupMemberRepository.findByGroupIdOrderByJoinedAtAsc(group.getId()).stream()
                .filter(candidate -> candidate.getUser().getId().equals(request.userId())).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Join this Watch Party before changing RSVP."));
        member.setRsvpStatus(status);
        member.setSelectedSeats(String.join(",", seats));
        groupMemberRepository.save(member);
        return new GroupMemberResponse(member.getUser().getId(), member.getUser().getName(), member.getRole().name(),
                member.getRsvpStatus().name(), seats);
    }
}
