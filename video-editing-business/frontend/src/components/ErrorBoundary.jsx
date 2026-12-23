import { Component } from 'react'
import { RefreshCw } from 'lucide-react'

export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) { console.error(error) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="min-h-[70vh] grid place-items-center px-6 text-center">
        <div className="glass rounded-3xl p-8 max-w-md">
          <h2 className="text-3xl font-display text-gradient">A new version is available</h2>
          <p className="mt-3 text-white/60">Please reload to continue.</p>
          <button type="button" className="btn-primary mt-6" onClick={() => window.location.reload()}>
            <RefreshCw size={16} /> Reload
          </button>
        </div>
      </div>
    )
  }
}
