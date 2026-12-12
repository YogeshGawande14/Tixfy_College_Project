package com.codeduo.tixify.controller;

import com.codeduo.tixify.service.DiscussionService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** REST endpoints for Friends Movie Discussion & Group Booking voting. */
@RestController
@RequestMapping("/api/discussions")
public class DiscussionController {

    private final DiscussionService discussionService;

    public DiscussionController(DiscussionService discussionService) {
        this.discussionService = discussionService;
    }

    public record CreateDiscussionRequest(String title, Integer userId, String memberNames) {}
    public record MessageRequest(Integer userId, String content) {}
    public record VoteRequest(Integer userId, Integer movieId) {}

    @GetMapping
    public List<Map<String, Object>> getAll() {
        return discussionService.getAllDiscussions();
    }

    @PostMapping
    public Map<String, Object> create(@RequestBody CreateDiscussionRequest req) {
        return discussionService.createDiscussion(req.title(), req.userId(), req.memberNames());
    }

    @GetMapping("/{id}")
    public Map<String, Object> getDetail(@PathVariable Integer id) {
        return discussionService.getDiscussionDetail(id);
    }

    @PostMapping("/{id}/messages")
    public Map<String, Object> postMessage(@PathVariable Integer id, @RequestBody MessageRequest req) {
        return discussionService.postMessage(id, req.userId(), req.content());
    }

    @PostMapping("/{id}/vote")
    public Map<String, Object> vote(@PathVariable Integer id, @RequestBody VoteRequest req) {
        return discussionService.voteMovie(id, req.userId(), req.movieId());
    }
}
