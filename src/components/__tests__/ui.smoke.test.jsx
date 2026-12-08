// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildPermalink, parsePermalink } from '@/lib/permalink';
import { useCalcStore } from '@/store/useCalcStore';
import ResultsTable from '@/components/ResultsTable';
import ExampleCard from '@/components/examples/ExampleCard';
import ConfigBar from '@/components/ConfigBar';
import PerformancePanel from '@/components/PerformancePanel';
import StencilAnimation from '@/components/tutorial/StencilAnimation';

// Lightweight stub for PlotlyChart / react-plotly.js
vi.mock('@/components/PlotlyChart', () => ({
  default: function MockPlotlyChart(props) {
    return (
      <div
        data-testid="mock-plotly-chart"
        data-trace-count={Array.isArray(props.data) ? props.data.length : 0}
      />
    );
  },
}));

/**
 * Install a configurable window.matchMedia mock for jsdom.
 * @param {boolean} reducedMotion
 */
function mockMatchMedia(reducedMotion = false) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches:
        query === '(prefers-reduced-motion: reduce)' ? reducedMotion : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

beforeEach(() => {
  mockMatchMedia(false);
  useCalcStore.setState({
    fn: 'sin(x)',
    x: 1,
    h: 0.1,
    methods: ['forward', 'central'],
    showComparisonOverlay: true,
    showSampleMarkers: true,
    showGrid: true,
    lineWidth: 2,
    hiddenOverlayMethods: [],
  });
});

afterEach(() => {
  cleanup();
});

describe('UI smoke tests', () => {
  it('round-trips permalinks with unusual expression characters', () => {
    const state = {
      fn: 'sin(x) + 0.5*x^2 / (1 + x)',
      x: -1.25,
      h: 0.001,
      methods: /** @type {import('@/lib/contracts').MethodId[]} */ ([
        'forward',
        'central',
        'div2',
      ]),
    };
    const url = buildPermalink(state);
    const query = url.slice(url.indexOf('?'));
    const restored = parsePermalink(query);
    expect(restored).toEqual(state);
  });

  it('ResultsTable shows High/Moderate/Low confidence badges and "n/a" when relError is undefined', () => {
    // At x=1, h=0.2 on sin(x): central relError < 0.1% (High), forward relError ~ 18% (Low)
    // At x=1, h=0.05 on sin(x): forward relError ~ 4.7% (Moderate), central relError < 0.1% (High)
    useCalcStore.setState({
      fn: 'sin(x)',
      x: 1,
      h: 0.05,
      methods: ['forward', 'central'],
    });
    const { rerender } = render(<ResultsTable />);
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.getByText('Moderate')).toBeInTheDocument();

    useCalcStore.setState({ h: 0.2, methods: ['forward'] });
    rerender(<ResultsTable />);
    expect(screen.getByText('Low')).toBeInTheDocument();

    // x^3 at x=0 has exact derivative 0 -> relError is undefined -> "n/a"
    useCalcStore.setState({ fn: 'x^3', x: 0, h: 0.1, methods: ['forward'] });
    rerender(<ResultsTable />);
    expect(screen.getByText('n/a')).toBeInTheDocument();
  });

  it('ExampleCard renders valid, not-differentiable, and invalid-domain statuses with correct links', () => {
    const validEx = {
      id: 'EX-01',
      title: 'Quadratic',
      category: 'polynomial',
      expression: 'x^2',
      x: 2,
      h: 0.1,
      exactDerivative: 4,
      derivativeFormula: "f'(x) = 2x",
      expectedStatus: /** @type {const} */ ('valid'),
      domainNotes: 'All real x.',
      suggestedMethods: /** @type {import('@/lib/contracts').MethodId[]} */ ([
        'central',
      ]),
      lesson: 'Exact for quadratic.',
    };

    const nonDiffEx = {
      ...validEx,
      id: 'EX-07',
      title: 'Non-differentiable',
      expression: 'abs(x)',
      x: 0,
      exactDerivative: null,
      derivativeFormula: 'Left derivative = -1; right derivative = +1',
      expectedStatus: /** @type {const} */ ('not-differentiable'),
      suggestedMethods: /** @type {import('@/lib/contracts').MethodId[]} */ ([
        'forward',
        'central',
      ]),
    };

    const invalidEx = {
      ...validEx,
      id: 'EX-10',
      title: 'Invalid domain',
      expression: 'ln(x)',
      x: -1,
      exactDerivative: null,
      domainNotes: 'Outside real domain.',
      expectedStatus: /** @type {const} */ ('invalid-domain'),
      suggestedMethods: /** @type {import('@/lib/contracts').MethodId[]} */ ([
        'forward',
        'central',
      ]),
    };

    render(
      <div>
        <ExampleCard example={validEx} theme="light" />
        <ExampleCard example={nonDiffEx} theme="light" />
        <ExampleCard example={invalidEx} theme="light" />
      </div>
    );

    expect(screen.getByText('valid')).toBeInTheDocument();
    expect(screen.getByText('not-differentiable')).toBeInTheDocument();
    expect(
      screen.getByText('Left derivative = -1; right derivative = +1')
    ).toBeInTheDocument();
    expect(screen.getByText('invalid-domain')).toBeInTheDocument();
    expect(screen.getByText('Outside real domain.')).toBeInTheDocument();

    const links = screen.getAllByRole('link', { name: /Open in Calculator/i });
    expect(links[2].getAttribute('href')).toContain('methods=central');
    expect(links[2].getAttribute('href')).not.toContain('forward');
  });

  it('ConfigBar rejects invalid config without changing store, and applies valid config', async () => {
    const user = userEvent.setup();
    const { container } = render(<ConfigBar />);
    const fileInput = /** @type {HTMLInputElement} */ (
      container.querySelector('input[type="file"]')
    );

    const badFile = new File(
      [JSON.stringify({ schemaVersion: 99, fn: 'sin(x)', x0: 1, h: 0.1, methods: ['forward'] })],
      'bad.json',
      { type: 'application/json' }
    );
    await user.upload(fileInput, badFile);
    expect(await screen.findByRole('alert')).toHaveTextContent(/schemaVersion/i);
    expect(useCalcStore.getState().fn).toBe('sin(x)');

    const goodFile = new File(
      [
        JSON.stringify({
          schemaVersion: 1,
          fn: 'cos(x)',
          x0: 0.5,
          h: 0.05,
          methods: ['central'],
        }),
      ],
      'good.json',
      { type: 'application/json' }
    );
    await user.upload(fileInput, goodFile);
    expect(await screen.findByRole('status')).toHaveTextContent(/Loaded config/i);
    expect(useCalcStore.getState().fn).toBe('cos(x)');
    expect(useCalcStore.getState().x).toBe(0.5);
    expect(useCalcStore.getState().methods).toEqual(['central']);
  });

  it('PerformancePanel renders "n/a" for null metrics and runs benchmark only on click', async () => {
    const user = userEvent.setup();
    useCalcStore.setState({ fn: '1/x', x: 0, h: 0.1, methods: ['forward'] });
    render(<PerformancePanel />);

    expect(screen.getAllByText(/n\/a/i).length).toBeGreaterThan(0);
    expect(
      screen.queryByText(/Evaluated \d+ valid examples/i)
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Benchmark across examples/i })
    );
    expect(
      await screen.findByText(/Evaluated 8 valid examples/i)
    ).toBeInTheDocument();
  });

  it('StencilAnimation does not autoplay under prefers-reduced-motion and Step advances frames', async () => {
    mockMatchMedia(true);
    const user = userEvent.setup();
    render(<StencilAnimation />);

    const playBtn = screen.getByRole('button', { name: /Play stencil animation/i });
    expect(playBtn).toBeDisabled();
    expect(screen.getByText(/Frame 1\//)).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Step to next animation frame/i })
    );
    expect(screen.getByText(/Frame 2\//)).toBeInTheDocument();
  });
});
