// ours: the project icon picker, opened from the space and repo heading menus. It runs in its own
// dialog because closing a mod copy cancels its pending calls: a popup that closed itself before
// the file picker returned lost the chosen file. Saves the copied image in repo.icons.
import { div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { closeOverlay, notify, pickFiles, props, setShared, shared } from "herdr";
import { copyIcon } from "./spaces.js";

export class RepoIconPicker {
  constructor(options, cx) {
    this.options = options;
    this.focus = cx.focus_handle();
    cx.spawn(async () => {
      try {
        const files = await pickFiles({ prompt: "Use as icon" });
        if (files?.[0]) {
          const path = await copyIcon([files[0]], "/");
          if (path) setShared("repo.icons", { ...(shared("repo.icons") ?? {}), [options.repo]: path });
          else notify({ title: "Can't use that file as an icon", body: "Pick an SVG, PNG, JPEG, WebP or ICO up to 512 KB.", level: "warning" });
        }
      } catch {}
      closeOverlay(props().overlay);
    });
  }

  render(t) {
    return v_flex().id("repo-icon").track_focus(this.focus)
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(props().overlay); cx.stop_propagation(); } })
      .w_full().min_h(0).p(18).bg(t.popover).text_color(t.foreground)
      .child(div().text_size(15).font_semibold().child("Project icon"))
      .child(div().pt(10).text_size(11.5).text_color(t.dim).child("Choose an SVG, PNG, JPEG, WebP or ICO up to 512 KB in the file picker."));
  }
}
