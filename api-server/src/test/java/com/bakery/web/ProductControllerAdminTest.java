package com.bakery.web;

import com.bakery.domain.Product;
import com.bakery.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ProductController.class)
@TestPropertySource(properties = "bakery.admin-token=secret")
class ProductControllerAdminTest {

    private static final String VALID_BODY = """
            {"name":"Croissant","category":"Pastries","price":60,"available":true}
            """;

    @Autowired
    private MockMvc mvc;

    @MockBean
    private ProductRepository products;

    @Test
    void createRejectsMissingAdminToken() throws Exception {
        mvc.perform(post("/api/products").contentType("application/json").content(VALID_BODY))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createRejectsUnsafeImageUrl() throws Exception {
        mvc.perform(post("/api/products").header("X-Admin-Token", "secret")
                        .contentType("application/json")
                        .content("""
                                {"name":"Bun","category":"Breads","price":30,"imageUrl":"javascript:alert(1)"}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void updateSavesHiddenStatus() throws Exception {
        Product existing = new Product("Bun", null, "Breads", new BigDecimal("30"), null);
        when(products.findById(1L)).thenReturn(Optional.of(existing));
        when(products.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        mvc.perform(put("/api/products/1").header("X-Admin-Token", "secret")
                        .contentType("application/json")
                        .content("""
                                {"name":"Bun","category":"Breads","price":30,"available":false}
                                """))
                .andExpect(status().isOk());

        verify(products).save(argThat(p -> !p.isAvailable()));
    }

    @Test
    void createRejectsWrongAdminToken() throws Exception {
        mvc.perform(post("/api/products").header("X-Admin-Token", "wrong")
                        .contentType("application/json").content(VALID_BODY))
                .andExpect(status().isUnauthorized());
    }
}
