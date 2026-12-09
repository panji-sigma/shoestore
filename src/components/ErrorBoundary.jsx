import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null, info: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    this.setState({ info })
    console.error(error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
        <h2>Terjadi kesalahan</h2>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: 11 }}>
          {String(this.state.error?.stack || this.state.error)}
        </pre>
        <h3>Komponen</h3>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: 11 }}>
          {this.state.info?.componentStack || '(belum ada)'}
        </pre>
        <button onClick={() => (window.location.href = '/')}>Ke beranda</button>
      </div>
    )
  }
}