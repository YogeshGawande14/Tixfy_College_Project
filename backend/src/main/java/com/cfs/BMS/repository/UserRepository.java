package com.cfs.BMS.repository;

import com.cfs.BMS.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Pageable;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User,Long> {

   Optional<User> findByEmail(String email);
   boolean existsByEmail(String email);
   boolean existsByPhone(String phone);
   boolean existsByRoleIgnoreCase(String role);
   @Query("select u from User u where (:excludeUserId is null or u.id <> :excludeUserId) and (lower(u.name) like lower(concat('%', :query, '%')) or lower(u.email) like lower(concat('%', :query, '%'))) order by u.name asc")
   java.util.List<User> searchForInvites(@Param("query") String query, @Param("excludeUserId") Long excludeUserId, Pageable pageable);
}
