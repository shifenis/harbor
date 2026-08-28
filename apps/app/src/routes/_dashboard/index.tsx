import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_dashboard/')({
  component: RouteComponent,
  staticData: {
    sectionTitle: 'Panoramica',
  },
})

function RouteComponent() {
  return <div>Hello "/_dashboard/"!</div>
}
