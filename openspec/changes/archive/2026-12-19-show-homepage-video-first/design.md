## Context

The hero has three manually navigated scenes with the film last. Playback follows visibility, user pause and motion preferences.

## Goals / Non-Goals

Make the film the initial scene without changing the order of the other two images or forcing autoplay when the browser disallows it.

## Decisions

Use the first DOM scene as the initial selection and start playback through the existing visibility-aware logic. Give the matching poster high fetch priority. Style the frame photo by name to keep its original crop after reordering.

## Risks / Trade-offs

Loading the film sooner can increase initial traffic. Keep the existing poster when reduced motion or playback failure prevents the film from playing. Pause when the scene leaves view.
