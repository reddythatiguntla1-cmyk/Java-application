package com.bakery.web;

import com.bakery.service.OrderService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(OrderController.class)
class OrderControllerValidationTest {

    @Autowired
    private MockMvc mvc;

    @MockBean
    private OrderService orderService;

    @Test
    void placeOrderRequiresDeliveryAddress() throws Exception {
        mvc.perform(post("/api/orders").contentType("application/json").content("""
                        {"customerName":"Asha","customerPhone":"9876543210",
                         "items":[{"productId":1,"quantity":2}]}
                        """))
                .andExpect(status().isBadRequest());
    }
}
