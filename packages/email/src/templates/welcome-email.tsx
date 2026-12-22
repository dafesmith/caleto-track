import { DUB_THUMBNAIL, DUB_WORDMARK, getPrettyUrl } from "@dub/utils";
import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Tailwind,
  Text,
} from "@react-email/components";
import { Footer } from "../components/footer";

export default function WelcomeEmail({
  email = "panic@thedis.co",
  workspace,
  unsubscribeUrl,
}: {
  email: string;
  workspace?: {
    slug: string;
    name: string;
    logo: string | null;
  };
  unsubscribeUrl: string;
}) {
  const workspaceUrl = workspace
    ? `https://track.caleto.com/${workspace?.slug}`
    : "https://track.caleto.com";

  return (
    <Html>
      <Head />
      <Preview>Welcome to Caleto Track</Preview>
      <Tailwind>
        <Body className="mx-auto my-auto bg-white font-sans">
          <Container className="mx-auto my-10 max-w-[600px] rounded border border-solid border-neutral-200 px-10 py-5">
            <Section className="mt-8">
              <Img src={DUB_WORDMARK} height="32" alt="Caleto Track" />
            </Section>
            <Heading className="mx-0 my-7 p-0 text-xl font-semibold text-black">
              Welcome to Caleto Track!
            </Heading>
            <Text className="mb-8 text-sm leading-6 text-neutral-600">
              Thank you for signing up for Caleto Track! You can now start creating and
              managing short links and track their performance.
            </Text>

            {workspace ? (
              <>
                <Heading className="mx-0 mb-2 p-0 text-base font-semibold text-black">
                  Your workspace
                </Heading>
                <Section className="mb-6 rounded-xl border border-solid border-neutral-200 bg-neutral-50 p-4">
                  <Row>
                    <Column width={10}>
                      <Img
                        src={workspace.logo || DUB_THUMBNAIL}
                        alt={workspace.name}
                        height="32"
                        width="32"
                        className="mr-4 rounded-md"
                      />
                    </Column>

                    <Column>
                      <Text className="text-md m-0 text-base font-semibold leading-none text-neutral-800">
                        {workspace.name}
                      </Text>

                      <Link
                        href={workspaceUrl}
                        className="m-0 text-xs font-medium text-neutral-600 underline"
                      >
                        {getPrettyUrl(workspaceUrl)}
                      </Link>
                    </Column>
                  </Row>
                </Section>
              </>
            ) : (
              <Hr />
            )}

            <Heading className="mx-0 mb-0 mt-6 p-0 text-base font-semibold text-black">
              Getting started
            </Heading>

            <Text className="mb-6 mt-0 text-sm leading-6 text-neutral-600">
              Get familiar with Caleto Track by exploring the platform and features.
            </Text>

            <Text className="mb-4 text-sm leading-6 text-neutral-600">
              1. Set up your domain:{" "}
              <Link
                href="https://caleto.com/track/help/article/how-to-add-custom-domain"
                className="text-neutral-600 underline underline-offset-2"
              >
                Add a custom domain
              </Link>{" "}
              or{" "}
              <Link
                href="https://caleto.com/track/help/article/free-dot-link-domain"
                className="text-neutral-600 underline underline-offset-2"
              >
                claim a free .link domain
              </Link>{" "}
              and start creating your branded short links.
            </Text>

            <Text className="mb-4 text-sm leading-6 text-neutral-600">
              2. Track conversions:{" "}
              <Link
                href="https://track.caleto.com/settings/tracking"
                className="text-neutral-600 underline underline-offset-2"
              >
                Install the Caleto Track tracking script
              </Link>{" "}
              to track conversions from your short links.
            </Text>

            <Text className="mb-4 text-sm leading-6 text-neutral-600">
              3. Explore analytics:{" "}
              <Link
                href="https://caleto.com/track/help/article/dub-analytics"
                className="text-neutral-600 underline underline-offset-2"
              >
                View the performance
              </Link>{" "}
              of your links with graphs and detailed analytics.
            </Text>

            <Text className="mb-4 text-sm leading-6 text-neutral-600">
              4. Explore the API:{" "}
              <Link
                href="https://caleto.com/track/docs"
                className="text-neutral-600 underline underline-offset-2"
              >
                Check out our docs
              </Link>{" "}
              to learn how to programmatically manage your Caleto Track links.
            </Text>

            <Section className="my-8">
              <Link
                className="rounded-lg bg-black px-4 py-2.5 text-center text-[14px] font-medium text-white no-underline"
                href="https://track.caleto.com"
              >
                Go to your dashboard
              </Link>
            </Section>

            <Footer email={email} marketing unsubscribeUrl={unsubscribeUrl} />
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}
