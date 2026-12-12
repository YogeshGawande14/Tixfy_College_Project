package com.codeduo.tixify.entity;

import jakarta.persistence.*;

/** Movie vote cast by a user inside a friends movie discussion. */
@Entity
@Table(name = "movie_votes")
public class MovieVote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "vote_id")
    private Integer id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "discussion_id", nullable = false)
    private MovieDiscussion discussion;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(optional = false)
    @JoinColumn(name = "movie_id", nullable = false)
    private Movie movie;

    public MovieVote() {}

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }

    public MovieDiscussion getDiscussion() { return discussion; }
    public void setDiscussion(MovieDiscussion discussion) { this.discussion = discussion; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public Movie getMovie() { return movie; }
    public void setMovie(Movie movie) { this.movie = movie; }
}
