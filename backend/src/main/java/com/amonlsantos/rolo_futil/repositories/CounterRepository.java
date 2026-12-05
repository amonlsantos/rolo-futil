package com.amonlsantos.rolo_futil.repositories;

import com.amonlsantos.rolo_futil.domain.entities.Counter;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CounterRepository extends JpaRepository<Counter, String> {

    /** Lê o contador travando a linha (SELECT ... FOR UPDATE) até o fim da transação. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Counter c where c.name = :name")
    Optional<Counter> findForUpdate(@Param("name") String name);
}
