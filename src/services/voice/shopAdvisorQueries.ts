import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CACHE_TIMES, queryKeys } from "@/lib/queryKeys";
import { isShopNotFound } from "@/lib/voice/shopAdvisor";
import {
  confirmShopImport,
  createShopAdvisor,
  createShopOption,
  createShopProduct,
  deleteShopAdvisor,
  deleteShopOption,
  deleteShopProduct,
  fetchShopAdvisor,
  fetchShopAnalytics,
  fetchShopCatalog,
  fetchShopProducts,
  previewShopImport,
  updateShopAdvisor,
  updateShopCatalogCurrency,
  updateShopOption,
  updateShopProduct,
} from "@/services/shopAdvisorService";
import type {
  ShopAdvisor,
  ShopAdvisorCreateInput,
  ShopAdvisorUpdateInput,
  ShopAnalyticsQuery,
  ShopOptionInput,
  ShopProductCreateInput,
  ShopProductsQuery,
  ShopProductUpdateInput,
} from "@/types/shopAdvisor";

/**
 * The workspace's Shop Advisor, or `null` when it has none (`404` = the create form, not an error).
 * Other failures (403 add-on missing, 400 not provisioned, network) surface as `error`.
 */
export function useShopAdvisor(options?: { enabled?: boolean }) {
  return useQuery<ShopAdvisor | null>({
    queryKey: queryKeys.voice.shopAdvisor(),
    queryFn: async () => {
      try {
        return await fetchShopAdvisor();
      } catch (err) {
        if (isShopNotFound(err)) return null;
        throw err;
      }
    },
    enabled: options?.enabled ?? true,
    staleTime: CACHE_TIMES.STANDARD,
    retry: (count, err) => !isShopNotFound(err) && count < 1,
  });
}

export function useShopCatalog(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.shopCatalog(),
    queryFn: fetchShopCatalog,
    enabled: options?.enabled ?? true,
    staleTime: CACHE_TIMES.STANDARD,
  });
}

export function useShopProducts(query: ShopProductsQuery, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.shopProducts(query),
    queryFn: () => fetchShopProducts(query),
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
    staleTime: CACHE_TIMES.LIVE_MONITOR,
  });
}

export function useShopAnalytics(query: ShopAnalyticsQuery, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.shopAnalytics(query),
    queryFn: () => fetchShopAnalytics(query),
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
    staleTime: CACHE_TIMES.STANDARD,
  });
}

/** Every write is live for the next call — there is no publish step. */
export function useShopAdvisorMutations() {
  const qc = useQueryClient();

  const refreshCatalog = () => {
    qc.invalidateQueries({ queryKey: queryKeys.voice.shopCatalog() });
    qc.invalidateQueries({ queryKey: [...queryKeys.voice.all, "shop-advisor", "products"] });
  };

  const createAdvisor = useMutation({
    mutationFn: (input: ShopAdvisorCreateInput) => createShopAdvisor(input),
    onSuccess: (advisor) => {
      qc.setQueryData(queryKeys.voice.shopAdvisor(), advisor);
      refreshCatalog();
    },
  });

  const updateAdvisor = useMutation({
    mutationFn: (input: ShopAdvisorUpdateInput) => updateShopAdvisor(input),
    onSuccess: (advisor) => qc.setQueryData(queryKeys.voice.shopAdvisor(), advisor),
  });

  const deleteAdvisor = useMutation({
    mutationFn: () => deleteShopAdvisor(),
    onSuccess: () => {
      qc.removeQueries({ queryKey: queryKeys.voice.shopCatalog() });
      qc.removeQueries({ queryKey: [...queryKeys.voice.all, "shop-advisor", "products"] });
      qc.removeQueries({ queryKey: [...queryKeys.voice.all, "shop-advisor", "analytics"] });
      qc.setQueryData(queryKeys.voice.shopAdvisor(), null);
      // Calls stay; their agent_name becomes null.
      qc.invalidateQueries({ queryKey: queryKeys.voice.calls() });
    },
  });

  const updateCurrency = useMutation({
    mutationFn: (currency: string) => updateShopCatalogCurrency(currency),
    onSuccess: (catalog) => {
      qc.setQueryData(queryKeys.voice.shopCatalog(), catalog);
      qc.setQueryData<ShopAdvisor | null>(
        queryKeys.voice.shopAdvisor(),
        (prev: ShopAdvisor | null | undefined) =>
          prev ? { ...prev, currency: catalog.currency } : prev,
      );
      refreshCatalog();
    },
  });

  const createProduct = useMutation({
    mutationFn: (input: ShopProductCreateInput) => createShopProduct(input),
    onSuccess: refreshCatalog,
  });

  const updateProduct = useMutation({
    mutationFn: ({ id, input }: { id: number; input: ShopProductUpdateInput }) =>
      updateShopProduct(id, input),
    onSuccess: refreshCatalog,
  });

  const deleteProduct = useMutation({
    mutationFn: (id: number) => deleteShopProduct(id),
    onSuccess: refreshCatalog,
  });

  const createOption = useMutation({
    mutationFn: ({ productId, input }: { productId: number; input: ShopOptionInput }) =>
      createShopOption(productId, input),
    onSuccess: refreshCatalog,
  });

  const updateOption = useMutation({
    mutationFn: ({
      productId,
      optionId,
      input,
    }: {
      productId: number;
      optionId: number;
      input: Partial<ShopOptionInput>;
    }) => updateShopOption(productId, optionId, input),
    onSuccess: refreshCatalog,
  });

  const deleteOption = useMutation({
    mutationFn: ({ productId, optionId }: { productId: number; optionId: number }) =>
      deleteShopOption(productId, optionId),
    onSuccess: refreshCatalog,
  });

  const previewImport = useMutation({ mutationFn: (file: File) => previewShopImport(file) });

  const confirmImport = useMutation({
    mutationFn: (file: File) => confirmShopImport(file),
    onSuccess: refreshCatalog,
  });

  return {
    createAdvisor,
    updateAdvisor,
    deleteAdvisor,
    updateCurrency,
    createProduct,
    updateProduct,
    deleteProduct,
    createOption,
    updateOption,
    deleteOption,
    previewImport,
    confirmImport,
  };
}
