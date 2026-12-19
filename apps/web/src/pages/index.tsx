import type { GetServerSideProps } from "next";

/** The catalog is the front door. */
export const getServerSideProps: GetServerSideProps = async () => ({
  redirect: { destination: "/races", permanent: false },
});
export default function Home() {
  return null;
}
