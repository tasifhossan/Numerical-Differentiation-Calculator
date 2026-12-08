import TutorialWalkthrough from '@/components/TutorialWalkthrough';
import StencilAnimation from '@/components/tutorial/StencilAnimation';

/**
 * Interactive Tutorial page for numerical differentiation methods,
 * conceptual stencil animations, and common pitfalls.
 * @returns {import('react').JSX.Element}
 */
export default function TutorialPage() {
  return (
    <div className="space-y-8">
      <TutorialWalkthrough />
      <StencilAnimation />
    </div>
  );
}
