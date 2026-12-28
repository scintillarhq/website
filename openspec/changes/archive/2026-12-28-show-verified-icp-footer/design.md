## Context

The shared footer already emits the official query URL. The site configuration currently depends entirely on an environment variable.

## Goals / Non-Goals

Show 粤ICP备2026217751号-1 on the company site. Preserve the existing consultation flow, navigation, visual design and police filing gate. Leave os.scintillar.cn untouched.

## Decisions

Use the verified value when PUBLIC_ICP is absent. Preserve the explicit blank preview convention and rejection of blank production inputs. Exercise the default in the two site builds and verify the link text inside the footer.

## Risks / Trade-offs

If the registration changes, update the default and regression expectation together. Check the independently hosted public pages separately and retain a backup before a public update.
