// ours: the project name prompt, opened from the repo heading's menu. Saves the name in repo.names
// (empty: back to the folder's name). The folder itself is never renamed.
import { div } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { closeOverlay, props, setShared, shared } from "herdr";

export class RepoNamePrompt {
  constructor(options, cx) {
    this.options = options;
    const value = shared("repo.names")?.[options.repo] ?? options.name ?? "";
    this.input = InputState.new({ value });
    if (value) this.input.set_selected_range({ start: 0, end: value.length });
    this.input.on("submit", () => this.save());
    this.focused = true;
    this.input.on("focus", (_e, cx) => { this.focused = true; cx.notify(); });
    this.input.on("blur", (_e, cx) => { this.focused = false; cx.notify(); });
    this.input.focus();
    cx.timer.after(600, () => this.input.focus());
    this.focus = cx.focus_handle();
  }

  save() {
    const { repo, name } = this.options;
    const text = this.input.value().trim();
    const names = { ...(shared("repo.names") ?? {}) };
    if (text && text !== name) names[repo] = text; else delete names[repo];
    setShared("repo.names", names);
    closeOverlay(props().overlay);
  }

  render(t) {
    const close = () => closeOverlay(props().overlay);
    const button = (id, text, primary, action) => h_flex().id(id).h(32).px(14).items_center().rounded(8)
      .border_1().border_color(primary ? t.solid : t.input).bg(primary ? t.solid : t.raised)
      .text_color(primary ? t.solid_foreground : t.foreground).text_size(12.5).font_medium().cursor_pointer()
      .hover(s => s.opacity(0.88)).on_click(action).child(text);
    return v_flex().id("repo-name").track_focus(this.focus)
      .on_key_down((e, cx) => { if (e.key === "escape") { close(); cx.stop_propagation(); } })
      .w_full().min_h(0).p(18).bg(t.popover).text_color(t.foreground)
      .child(h_flex().items_center().child(div().flex_1().text_size(15).font_semibold().child("Project name"))
        .child(div().text_size(11).text_color(t.dim).child("Esc")))
      .child(div().pt(16).pb(7).text_size(11.5).text_color(t.dim).child(`Shown in the sidebar for ${this.options.name}`))
      .child(Input.new(this.input).h(36).px(10).rounded(9).border_1().border_color(this.focused ? t.accent : t.input).bg(t.background).text_size(12.8).text_color(t.foreground))
      .child(div().pt(6).text_size(11.5).text_color(t.dim).child("The folder keeps its name. Empty: back to the folder's name."))
      .child(h_flex().pt(20).gap(8).justify_end()
        .child(button("rn-cancel", "Cancel", false, close))
        .child(button("rn-save", "Save", true, () => this.save())));
  }
}
