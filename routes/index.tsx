import SectionManager from "@/islands/HomeSections.tsx";
import { TbBrandGithubFilled, TbCards } from "@preact-icons/tb";
import { Head } from "fresh/runtime";
import { define } from "../utils.ts";

export default define.page(function Home() {
  return (
    <div class="mx-auto min-h-screen flex flex-col items-center">
      <Head>
        <title>Munchkin Companion</title>
      </Head>
      <div class=" p-4 w-screen mx-auto flex flex-1 flex-col items-center justify-center">
        <TbCards class="w-20 h-20" />
        <h1 class="text-4xl text-center font-bold">
          Munchkin<br />Companion
        </h1>
        <SectionManager />
      </div>
      <footer className="footer sm:footer-horizontal footer-center bg-base-300 text-base-content p-4">
        <aside>
          <p>
            Munchkin Companion · Steve Jackson Games fan app <br /> by{" "}
            <b>Bisca, Rick, Zanzi</b>{" "}
            <a
              href="https://github.com/Zanzibarr/munchkin-companion"
              target="_blank"
              class="ml-2"
            >
              <TbBrandGithubFilled size={25} class="inline!" />
            </a>
          </p>
        </aside>
      </footer>
    </div>
  );
});
