package com.amonlsantos.rolo_futil.domain;

public enum Permission {
    POST_CREATE,
    POST_EDIT_OWN,
    POST_EDIT_ANY,
    POST_DELETE,
    POST_PUBLISH,
    POST_VIEW_DRAFTS,
    USER_ROLE_MANAGE,
    /** Criar/excluir tags e categorias */
    TAXONOMY_MANAGE
}
