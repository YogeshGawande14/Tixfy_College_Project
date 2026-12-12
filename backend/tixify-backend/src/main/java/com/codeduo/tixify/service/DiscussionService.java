package com.codeduo.tixify.service;

import com.codeduo.tixify.entity.*;
import com.codeduo.tixify.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.stream.Collectors;

/** Business logic for Friends Movie Discussion, Voting, and Consensus. */
@Service
public class DiscussionService {

    private final MovieDiscussionRepository discussionRepository;
    private final DiscussionMessageRepository messageRepository;
    private final MovieVoteRepository voteRepository;
    private final UserRepository userRepository;
    private final MovieRepository movieRepository;

    public DiscussionService(
            MovieDiscussionRepository discussionRepository,
            DiscussionMessageRepository messageRepository,
            MovieVoteRepository voteRepository,
            UserRepository userRepository,
            MovieRepository movieRepository) {
        this.discussionRepository = discussionRepository;
        this.messageRepository = messageRepository;
        this.voteRepository = voteRepository;
        this.userRepository = userRepository;
        this.movieRepository = movieRepository;
    }

    public List<Map<String, Object>> getAllDiscussions() {
        return discussionRepository.findAll().stream().map(this::toSummary).toList();
    }

    public Map<String, Object> createDiscussion(String title, Integer userId, String memberNames) {
        User creator = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        MovieDiscussion d = new MovieDiscussion();
        d.setTitle(title);
        d.setCreatedBy(creator);
        d.setMemberNames(memberNames);
        return toSummary(discussionRepository.save(d));
    }

    public Map<String, Object> getDiscussionDetail(Integer discussionId) {
        MovieDiscussion d = discussionRepository.findById(discussionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Discussion not found"));

        List<Map<String, Object>> messages = messageRepository
                .findByDiscussionIdOrderBySentAtAsc(discussionId)
                .stream()
                .map(m -> Map.<String, Object>of(
                        "id", m.getId(),
                        "userName", m.getUser().getName(),
                        "content", m.getContent(),
                        "sentAt", m.getSentAt().toString()
                ))
                .toList();

        List<MovieVote> votes = voteRepository.findByDiscussionId(discussionId);
        Map<Integer, Long> tally = votes.stream()
                .collect(Collectors.groupingBy(v -> v.getMovie().getId(), Collectors.counting()));

        List<Map<String, Object>> voteSummary = votes.stream()
                .map(v -> Map.<String, Object>of(
                        "userName", v.getUser().getName(),
                        "movieId", v.getMovie().getId(),
                        "movieTitle", v.getMovie().getTitle()
                ))
                .toList();

        Integer leadingMovieId = tally.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse(null);

        Map<String, Object> result = new LinkedHashMap<>(toSummary(d));
        result.put("messages", messages);
        result.put("votes", voteSummary);
        result.put("leadingMovieId", leadingMovieId);
        return result;
    }

    public Map<String, Object> postMessage(Integer discussionId, Integer userId, String content) {
        MovieDiscussion d = discussionRepository.findById(discussionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Discussion not found"));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        DiscussionMessage m = new DiscussionMessage();
        m.setDiscussion(d);
        m.setUser(user);
        m.setContent(content);
        DiscussionMessage saved = messageRepository.save(m);
        return Map.of(
                "id", saved.getId(),
                "userName", user.getName(),
                "content", saved.getContent(),
                "sentAt", saved.getSentAt().toString()
        );
    }

    public Map<String, Object> voteMovie(Integer discussionId, Integer userId, Integer movieId) {
        MovieDiscussion d = discussionRepository.findById(discussionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Discussion not found"));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        Movie movie = movieRepository.findById(movieId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found"));

        MovieVote vote = voteRepository.findByDiscussionIdAndUserId(discussionId, userId)
                .orElseGet(() -> {
                    MovieVote v = new MovieVote();
                    v.setDiscussion(d);
                    v.setUser(user);
                    return v;
                });
        vote.setMovie(movie);
        voteRepository.save(vote);
        return getDiscussionDetail(discussionId);
    }

    private Map<String, Object> toSummary(MovieDiscussion d) {
        return Map.of(
                "id", d.getId(),
                "title", d.getTitle(),
                "createdByName", d.getCreatedBy().getName(),
                "memberNames", d.getMemberNames() != null ? d.getMemberNames() : "",
                "createdAt", d.getCreatedAt().toString()
        );
    }
}
