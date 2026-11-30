import React from 'react';

export class AppErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error('PresyoNatin could not render this page:', error);
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="app-error" role="alert">
          <p className="eyebrow">Page error</p>
          <h1>We could not show this page.</h1>
          <p>Try reloading. If the problem continues, return to the home page.</p>
          <div>
            <button className="button button--primary" type="button" onClick={() => window.location.reload()}>Reload page</button>
            <a className="button" href="/">Go to home</a>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
