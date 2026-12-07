import Layout from "@theme/Layout";
import { useDirection } from "../appearance";
import { Showcase } from "../workbench";

export default function Workbench() {
  const { direction, setDirection } = useDirection();
  return (
    <Layout
      title="Workbench"
      description="Test Prismode components, theme controls, and rendering states."
    >
      <Showcase direction={direction} onDirection={setDirection} />
    </Layout>
  );
}
