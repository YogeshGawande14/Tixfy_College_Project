package com.codeduo.tixify.entity;

import jakarta.persistence.*;

/** Theater entity mapping to the THEATERS table. */
@Entity
@Table(name = "theaters")
public class Theater {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "theater_id")
    private Integer id;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, length = 255)
    private String address;

    @ManyToOne(optional = false)
    @JoinColumn(name = "city_id", nullable = false)
    private City city;

    @ManyToOne
    @JoinColumn(name = "owner_id")
    private User owner;

    public Theater() {}

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public City getCity() { return city; }
    public void setCity(City city) { this.city = city; }

    public User getOwner() { return owner; }
    public void setOwner(User owner) { this.owner = owner; }
}
