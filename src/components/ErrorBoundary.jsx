import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error(error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
        <h2>Terjadi kesalahan</h2>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>
          {String(this.state.error?.stack || this.state.error)}
        </pre>
        <button onClick={() => (window.location.href = '/')}>Ke beranda</button>
      </div>
    )
  }
}