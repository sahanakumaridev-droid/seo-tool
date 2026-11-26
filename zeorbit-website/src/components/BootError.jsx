import { Component } from 'react'

export default class BootError extends Component {
  constructor(props) {
    super(props)
    this.state = { err: null }
  }

  static getDerivedStateFromError(err) {
    return { err }
  }

  render() {
    if (!this.state.err) return this.props.children
    const message = String(this.state.err?.stack || this.state.err?.message || this.state.err)
    return (
      <main style={{ maxWidth: 720, margin: '4rem auto', padding: '0 1.25rem', fontFamily: 'system-ui, sans-serif' }}>
        <h1 style={{ fontSize: 28, margin: '0 0 12px' }}>ZeOrbit hit a page error</h1>
        <p style={{ color: '#4b5563' }}>Reload, or open the homepage while we fix this view.</p>
        <pre style={{ whiteSpace: 'pre-wrap', background: '#f4f4f5', padding: 16, borderRadius: 12, fontSize: 12 }}>{message}</pre>
        <p><a href="/">Go to the homepage</a></p>
      </main>
    )
  }
}
