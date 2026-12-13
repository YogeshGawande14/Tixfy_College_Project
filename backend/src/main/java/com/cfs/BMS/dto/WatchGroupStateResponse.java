package com.cfs.BMS.dto;

import java.util.List;

public record WatchGroupStateResponse(WatchGroupResponse group,
                                      List<GroupMemberResponse> members,
                                      List<GroupMessageResponse> messages) {
}
