package com.cfs.BMS.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class CorsConfig  {

    private final PortalAuthInterceptor portalAuthInterceptor;

    public CorsConfig(PortalAuthInterceptor portalAuthInterceptor) {
        this.portalAuthInterceptor = portalAuthInterceptor;
    }

    @Bean
    public WebMvcConfigurer corsConfigMapping() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/api/**")
                        .allowedOrigins("*")
                        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                        .allowedHeaders("Authorization", "Content-Type");
            };

            @Override
            public void addInterceptors(org.springframework.web.servlet.config.annotation.InterceptorRegistry registry) {
                registry.addInterceptor(portalAuthInterceptor).addPathPatterns("/api/**");
            }
        };
    }


}

