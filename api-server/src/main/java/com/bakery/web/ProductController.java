package com.bakery.web;

import com.bakery.domain.Product;
import com.bakery.dto.ProductRequest;
import com.bakery.repository.ProductRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    static final String ADMIN_HEADER = "X-Admin-Token";

    private final ProductRepository products;
    private final String adminToken;

    public ProductController(ProductRepository products, @Value("${bakery.admin-token:}") String adminToken) {
        this.products = products;
        this.adminToken = adminToken;
    }

    @GetMapping
    public List<Product> list(@RequestParam(required = false) String category) {
        if (category == null || category.isBlank()) {
            return products.findByAvailableTrueOrderByCategoryAscNameAsc();
        }
        return products.findByAvailableTrueAndCategoryIgnoreCaseOrderByNameAsc(category);
    }

    @GetMapping("/{id}")
    public Product get(@PathVariable Long id) {
        return find(id);
    }

    /** Every product, including unavailable ones. Used by the admin page. */
    @GetMapping("/admin")
    public List<Product> listAll(@RequestHeader(value = ADMIN_HEADER, required = false) String token) {
        requireAdmin(token);
        return products.findAllByOrderByCategoryAscNameAsc();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Product create(@RequestHeader(value = ADMIN_HEADER, required = false) String token,
                          @Valid @RequestBody ProductRequest request) {
        requireAdmin(token);
        Product product = new Product(request.name(), request.description(), request.category(),
                request.price(), request.emoji());
        product.update(request.name(), request.description(), request.category(), request.price(),
                request.emoji(), request.imageUrl(), request.isAvailable());
        return products.save(product);
    }

    @PutMapping("/{id}")
    public Product update(@RequestHeader(value = ADMIN_HEADER, required = false) String token,
                          @PathVariable Long id,
                          @Valid @RequestBody ProductRequest request) {
        requireAdmin(token);
        Product product = find(id);
        product.update(request.name(), request.description(), request.category(), request.price(),
                request.emoji(), request.imageUrl(), request.isAvailable());
        return products.save(product);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestHeader(value = ADMIN_HEADER, required = false) String token,
                       @PathVariable Long id) {
        requireAdmin(token);
        products.delete(find(id));
    }

    private Product find(Long id) {
        return products.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found: " + id));
    }

    /** Writes are disabled unless ADMIN_TOKEN is configured on the server. */
    private void requireAdmin(String token) {
        if (adminToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Product management is disabled: ADMIN_TOKEN is not set on the server");
        }
        if (token == null || !MessageDigest.isEqual(
                adminToken.getBytes(StandardCharsets.UTF_8), token.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid admin token");
        }
    }
}
