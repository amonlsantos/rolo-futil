package com.amonlsantos.rolo_futil.domain.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Contador persistente com nome (ex.: "post_sequence").
 * Guarda o último valor entregue, então números nunca se repetem, mesmo se o último post for excluído.
 */
@Entity
@Table(name = "counters")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Counter {
    @Id
    private String name;

    @Column(name = "current_value", nullable = false)
    private int value;
}
