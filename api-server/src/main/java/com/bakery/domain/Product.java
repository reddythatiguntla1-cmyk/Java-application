package com.bakery.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(length = 500)
    private String description;

    @Column(nullable = false)
    private String category;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    private String emoji;

    @Column(length = 500)
    private String imageUrl;

    @Column(nullable = false)
    private boolean available = true;

    protected Product() {
    }

    public Product(String name, String description, String category, BigDecimal price, String emoji) {
        this.name = name;
        this.description = description;
        this.category = category;
        this.price = price;
        this.emoji = emoji;
    }

    public void update(String name, String description, String category, BigDecimal price,
                       String emoji, String imageUrl, boolean available) {
        this.name = name;
        this.description = description;
        this.category = category;
        this.price = price;
        this.emoji = emoji;
        this.imageUrl = imageUrl;
        this.available = available;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public String getCategory() {
        return category;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public String getEmoji() {
        return emoji;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public boolean isAvailable() {
        return available;
    }
}
