package com.bakery.config;

import com.bakery.domain.Product;
import com.bakery.repository.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/** Seeds the catalogue on first start so the storefront has something to show. */
@Component
public class DataSeeder implements CommandLineRunner {

    private final ProductRepository products;

    public DataSeeder(ProductRepository products) {
        this.products = products;
    }

    @Override
    public void run(String... args) {
        if (products.count() > 0) {
            return;
        }
        products.saveAll(List.of(
                new Product("Sourdough Loaf", "Slow-fermented with a crisp crust and tangy chew", "Breads", price("220"), "🍞"),
                new Product("Multigrain Bread", "Seeds and oats baked into a hearty everyday loaf", "Breads", price("180"), "🥖"),
                new Product("Brown Bread", "Whole wheat loaf, soft and lightly sweet", "Breads", price("95"), "🥯"),
                new Product("Chocolate Truffle Cake", "Dark chocolate ganache over moist cocoa sponge", "Cakes", price("650"), "🎂"),
                new Product("Red Velvet Cake", "Classic velvet crumb with cream cheese frosting", "Cakes", price("700"), "🍰"),
                new Product("Black Forest Cake", "Cherries, whipped cream and chocolate shavings", "Cakes", price("550"), "🍒"),
                new Product("Butter Croissant", "Flaky, buttery layers baked golden every morning", "Pastries", price("120"), "🥐"),
                new Product("Chocolate Eclair", "Choux pastry filled with rich chocolate custard", "Pastries", price("90"), "🍫"),
                new Product("Blueberry Muffin", "Packed with juicy blueberries and a sugar crust", "Pastries", price("80"), "🫐"),
                new Product("Chocolate Chip Cookies", "Chewy cookies loaded with chocolate chips", "Cookies", price("40"), "🍪"),
                new Product("Butter Cookies", "Melt-in-the-mouth cookies, 500 g box", "Cookies", price("250"), "🧈"),
                new Product("Paneer Puff", "Spiced paneer filling in a crispy puff pastry", "Savoury", price("45"), "🥟")
        ));
    }

    private static BigDecimal price(String value) {
        return new BigDecimal(value);
    }
}
