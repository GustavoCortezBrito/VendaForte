import ProposalBuilder from '@/components/admin/proposta/ProposalBuilder'
import { catalogModels } from '@/lib/proposal-catalog'

/** Gerador de propostas: só no painel, atrás do login, porque leva preço e dados de cliente. */
export default function PropostasPage() {
  return <ProposalBuilder models={catalogModels()} />
}
