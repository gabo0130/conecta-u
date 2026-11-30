"use client";

import { useCallback, useEffect, useState } from "react";
import { apiClient } from "@/apis/client";
import type { SharedRequest } from "@/apis/shared-request";
import { getErrorMessage } from "@/utils/get-error-message";

/**
 * ADMIN: un catálogo con sus inactivos (v2.3: facultades, departamentos, semilleros y grupos,
 * áreas de conocimiento). Tras crear o editar invalida los catálogos públicos que dependen de él,
 * para que perfil, registro y proyectos vean el cambio sin recargar la pestaña.
 */
export function useAdminCatalog<T, C, U = Partial<C>>(options: {
  path: string;
  key: string;
  errorMessage: string;
  invalidates?: SharedRequest<unknown>[];
}) {
  const { path, key, errorMessage, invalidates = [] } = options;
  const [items, setItems] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get<Record<string, T[]>>(`/admin/catalogs/${path}`);
      setItems(response.data[key] ?? []);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, errorMessage));
    } finally {
      setIsLoading(false);
    }
  }, [path, key, errorMessage]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const mutate = async (request: () => Promise<unknown>) => {
    await request();
    invalidates.forEach((shared) => shared.clear());
    await reload();
  };

  return {
    items,
    isLoading,
    error,
    reload,
    create: (payload: C) => mutate(() => apiClient.post(`/admin/catalogs/${path}`, payload)),
    update: (id: string, payload: U) => mutate(() => apiClient.patch(`/admin/catalogs/${path}/${id}`, payload)),
  };
}
