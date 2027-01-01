package com.cfs.BMS.service;

import com.cfs.BMS.dto.CreateWatchGroupRequest;
import com.cfs.BMS.dto.WatchGroupResponse;
import com.cfs.BMS.entity.*;
import com.cfs.BMS.repository.GroupMemberRepository;
import com.cfs.BMS.repository.ShowRepository;
import com.cfs.BMS.repository.UserRepository;
import com.cfs.BMS.repository.WatchGroupRepository;
import jakarta.persistence.Column;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class WatchGroupServiceTest {

    @Test
    void createsGroupCodeThatFitsDatabaseColumn() throws Exception {
        WatchGroupRepository watchGroups = mock(WatchGroupRepository.class);
        GroupMemberRepository members = mock(GroupMemberRepository.class);
        UserRepository users = mock(UserRepository.class);
        ShowRepository shows = mock(ShowRepository.class);
        GroupMessageService messages = mock(GroupMessageService.class);

        User host = new User();
        host.setId(1L);
        host.setName("Host");
        when(users.findById(1L)).thenReturn(Optional.of(host));

        Movie movie = new Movie();
        movie.setId(2L);
        movie.setTitle("Test Movie");
        Theater theater = new Theater();
        theater.setName("Test Theater");
        Screen screen = new Screen();
        screen.setTheater(theater);
        Show show = new Show();
        show.setId(3L);
        show.setMovie(movie);
        show.setScreen(screen);
        show.setShowDate(LocalDate.now().plusDays(1));
        show.setStartTime(LocalTime.of(18, 0));
        show.setTicketPrice(180.0);
        when(shows.findById(3L)).thenReturn(Optional.of(show));

        when(watchGroups.existsByGroupCode(anyString())).thenReturn(false);
        when(watchGroups.save(any(WatchGroup.class))).thenAnswer(invocation -> {
            WatchGroup group = invocation.getArgument(0);
            group.setId(4L);
            group.setCreatedAt(LocalDateTime.now());
            return group;
        });

        WatchGroupService service = new WatchGroupService(watchGroups, members, users, shows, messages);
        WatchGroupResponse response = service.create(
                new CreateWatchGroupRequest(1L, 2L, 3L, "Friday movie night"));

        int columnLength = WatchGroup.class.getDeclaredField("groupCode")
                .getAnnotation(Column.class).length();
        assertEquals(16, columnLength);
        assertEquals(columnLength, response.groupCode().length());
        assertTrue(response.groupCode().matches("TXF-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{12}"));
        verify(members).save(any(GroupMember.class));
    }
}
