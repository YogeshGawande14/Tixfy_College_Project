package com.codeduo.tixify.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** Message posted inside a friends movie discussion. */
@Entity
@Table(name = "discussion_messages")
public class DiscussionMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "message_id")
    private Integer id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "discussion_id", nullable = false)
    private MovieDiscussion discussion;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 1000)
    private String content;

    @Column(name = "sent_at", nullable = false)
    private LocalDateTime sentAt = LocalDateTime.now();

    public DiscussionMessage() {}

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }

    public MovieDiscussion getDiscussion() { return discussion; }
    public void setDiscussion(MovieDiscussion discussion) { this.discussion = discussion; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public LocalDateTime getSentAt() { return sentAt; }
    public void setSentAt(LocalDateTime sentAt) { this.sentAt = sentAt; }
}
