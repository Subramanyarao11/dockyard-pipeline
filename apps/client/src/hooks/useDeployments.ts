import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'

export function useDeployments() {
  return useQuery({
    queryKey: ['deployments'],
    queryFn: api.listDeployments,
    refetchInterval: 3000,
  })
}

export function useCreateDeployment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ gitUrl, file, envText }: { gitUrl?: string; file?: File; envText?: string }) =>
      file ? api.createFromUpload(file, envText) : api.createFromGit(gitUrl!, envText),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deployments'] }),
  })
}

export function useDeleteDeployment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.deleteDeployment,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deployments'] }),
  })
}

