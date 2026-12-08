import ExamplesCatalog from '@/components/examples/ExamplesCatalog';
import DatasetsSection from '@/components/examples/DatasetsSection';

/**
 * Examples, Practical Applications, and Datasets page.
 * @returns {import('react').JSX.Element}
 */
export default function ExamplesPage() {
  return (
    <div className="space-y-10">
      <ExamplesCatalog />
      <DatasetsSection />
    </div>
  );
}
