package com.bakery.repository;

import com.bakery.domain.Product;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {

    List<Product> findByAvailableTrueOrderByCategoryAscNameAsc();

    List<Product> findByAvailableTrueAndCategoryIgnoreCaseOrderByNameAsc(String category);

    List<Product> findAllByOrderByCategoryAscNameAsc();
}
