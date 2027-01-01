package com.cfs.BMS.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;

@Configuration
public class CorsConfig  {

    private final PortalAuthInterceptor portalAuthInterceptor;

    @Value("${tixify.cors.allowed-origins:*}")
    private String allowedOrigins;

    public CorsConfig(PortalAuthInterceptor portalAuthInterceptor) {
        this.portalAuthInterceptor = portalAuthInterceptor;
    }

    @Bean
    public WebMvcConfigurer corsConfigMapping() {
        String[] patterns = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toArray(String[]::new);
        if (patterns.length == 0) {
            patterns = new String[]{"http://localhost:5500"};
        }
        final String[] finalPatterns = patterns;
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/api/**")
                        .allowedOriginPatterns(finalPatterns)
                        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                        .allowedHeaders("Authorization", "Content-Type", "X-Admin-Setup-Token");
            };

            @Override
            public void addInterceptors(org.springframework.web.servlet.config.annotation.InterceptorRegistry registry) {
                registry.addInterceptor(portalAuthInterceptor).addPathPatterns("/api/**");
            }
        };
    }


}

