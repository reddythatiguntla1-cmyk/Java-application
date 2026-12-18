package com.bakery.service;

import com.bakery.domain.Order;
import com.bakery.domain.OrderItem;
import com.bakery.domain.Product;
import com.bakery.dto.CreateOrderRequest;
import com.bakery.dto.CreateOrderRequest.OrderLine;
import com.bakery.dto.OrderResponse;
import com.bakery.repository.OrderRepository;
import com.bakery.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class OrderService {

    private final ProductRepository products;
    private final OrderRepository orders;

    public OrderService(ProductRepository products, OrderRepository orders) {
        this.products = products;
        this.orders = orders;
    }

    @Transactional
    public OrderResponse placeOrder(CreateOrderRequest request) {
        Order order = new Order(request.customerName().trim(), request.customerPhone().trim(),
                request.deliveryAddress().trim());

        for (OrderLine line : request.items()) {
            // Prices always come from the database, never from the client.
            Product product = products.findById(line.productId())
                    .filter(Product::isAvailable)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Product is not available: " + line.productId()));
            order.addItem(new OrderItem(product.getId(), product.getName(), product.getPrice(), line.quantity()));
        }

        return OrderResponse.from(orders.save(order));
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> listOrders() {
        return orders.findAllByOrderByCreatedAtDesc().stream()
                .map(OrderResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrder(Long id) {
        return orders.findById(id)
                .map(OrderResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found: " + id));
    }
}
