-- Schema inicial (equivalente ao que o Hibernate criava com ddl-auto=update).
-- Mudanças futuras no modelo: crie V2__descricao.sql, V3__..., nunca edite um arquivo já aplicado.

CREATE TABLE users (
    id         uuid                        NOT NULL PRIMARY KEY,
    created_at timestamp(6) without time zone NOT NULL,
    email      varchar(255)                NOT NULL CONSTRAINT uk_users_email UNIQUE,
    name       varchar(255)                NOT NULL,
    password   varchar(255)                NOT NULL
);

CREATE TABLE user_roles (
    id      uuid         NOT NULL PRIMARY KEY,
    role    varchar(255) NOT NULL CONSTRAINT user_roles_role_check CHECK (role IN ('EDITOR', 'ADMIN')),
    user_id uuid         NOT NULL
);

CREATE TABLE categories (
    id   uuid         NOT NULL PRIMARY KEY,
    name varchar(255) NOT NULL CONSTRAINT uk_categories_name UNIQUE
);

CREATE TABLE tags (
    id   uuid         NOT NULL PRIMARY KEY,
    name varchar(255) NOT NULL CONSTRAINT uk_tags_name UNIQUE
);

CREATE TABLE counters (
    name          varchar(255) NOT NULL PRIMARY KEY,
    current_value integer      NOT NULL
);

CREATE TABLE posts (
    id              uuid                           NOT NULL PRIMARY KEY,
    title           varchar(255)                   NOT NULL,
    content         text                           NOT NULL,
    status          varchar(255)                   NOT NULL CONSTRAINT posts_status_check CHECK (status IN ('DRAFT', 'PUBLISHED')),
    created_at      timestamp(6) without time zone NOT NULL,
    updated_at      timestamp(6) without time zone NOT NULL,
    published_at    timestamp(6) without time zone,
    sequence_number integer                        CONSTRAINT uk_posts_sequence_number UNIQUE,
    author_id       uuid                           NOT NULL CONSTRAINT fk_posts_author REFERENCES users (id),
    category_id     uuid                           NOT NULL CONSTRAINT fk_posts_category REFERENCES categories (id),
    poster_key      varchar(255),
    tmdb_type       varchar(255)                   CONSTRAINT posts_tmdb_type_check CHECK (tmdb_type IN ('MOVIE', 'TV')),
    tmdb_id         integer,
    season_number   integer
);

CREATE INDEX idx_posts_status_sequence ON posts (status, sequence_number);
CREATE INDEX idx_posts_status_published_at ON posts (status, published_at);

CREATE TABLE post_tags (
    post_id uuid NOT NULL CONSTRAINT fk_post_tags_post REFERENCES posts (id),
    tag_id  uuid NOT NULL CONSTRAINT fk_post_tags_tag REFERENCES tags (id),
    PRIMARY KEY (post_id, tag_id)
);
