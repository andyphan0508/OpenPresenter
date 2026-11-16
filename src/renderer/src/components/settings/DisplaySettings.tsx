import { useStore } from "../../store";
import type { OutputSettings } from "../../types";
import { ColorInput, Field } from "../ui/Field";

export function DisplaySettings() {
  const output = useStore((s) => s.outputSettings);
  const settings = useStore((s) => s.settings);
  const themes = useStore((s) => s.themes);
  const media = useStore((s) => s.media);
  const { updateOutputSettings, updateSettings } = useStore.getState();

  return (
    <div className="grid grid-cols-2 gap-5">
      <Field label="Màu nền khi trống">
        {(id) => (
          <ColorInput
            id={id}
            value={output.backgroundColor}
            onChange={(backgroundColor) =>
              updateOutputSettings({ backgroundColor })
            }
          />
        )}
      </Field>
      <Field label="Đồng hồ trên màn hình khán phòng">
        {(id) => (
          <select
            id={id}
            value={output.showClock ? output.clockPosition : "off"}
            onChange={(e) =>    
              e.target.value === "off"
                ? updateOutputSettings({ showClock: false })
                : updateOutputSettings({
                    showClock: true,
                    clockPosition: e.target
                      .value as OutputSettings["clockPosition"],
                  })
            }
            className="input"
          >
            <option value="off">Tắt</option>
            <option value="top-left">Trên trái</option>
            <option value="top-right">Trên phải</option>
            <option value="bottom-left">Dưới trái</option>
            <option value="bottom-right">Dưới phải</option>
          </select>
        )}
      </Field>
      <Field label="Theme mặc định cho bài hát">
        {(id) => (
          <select
            id={id}
            value={settings.songThemeId}
            onChange={(e) => updateSettings({ songThemeId: e.target.value })}
            className="input"
          >
            {themes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Theme mặc định cho Kinh Thánh">
        {(id) => (
          <select
            id={id}
            value={settings.bibleThemeId}
            onChange={(e) => updateSettings({ bibleThemeId: e.target.value })}
            className="input"
          >
            {themes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Bố cục giao diện" hint="Kiểu ProPresenter 6: xem trước, thư viện và chương trình xếp ở cột trái; nút xóa trên thanh công cụ.">
        {(id) => (
          <select
            id={id}
            value={settings.uiLayout}
            onChange={(e) => updateSettings({ uiLayout: e.target.value as "pro7" | "pro6" })}
            className="input"
          >
            <option value="pro7">Kiểu ProPresenter 7</option>
            <option value="pro6">Kiểu ProPresenter 6</option>
          </select>
        )}
      </Field>
      <Field label="Logo (F6)" hint="Ảnh trong thư viện Media, hiện toàn màn hình khi bấm F6 hoặc nút Logo.">
        {(id) => (
          <select
            id={id}
            value={settings.logoMediaId}
            onChange={(e) => updateSettings({ logoMediaId: e.target.value })}
            className="input"
          >
            <option value="">— Chưa chọn —</option>
            {media
              .filter((m) => m.type === "image")
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
          </select>
        )}
      </Field>
      <label className="col-span-2 flex items-start gap-2 text-[13px] text-fg">
        <input
          type="checkbox"
          checked={settings.uiMotion}
          onChange={(e) => updateSettings({ uiMotion: e.target.checked })}
          className="mt-0.5 accent-select"
        />
        <span>
          Hiệu ứng giao diện (nảy khi bấm, slide vừa chiếu nhún nhẹ)
          <span className="block text-2xs text-muted">Chỉ trong cửa sổ điều khiển, không ảnh hưởng màn chiếu. Tắt nếu máy yếu; cũng tự tắt khi macOS bật Giảm chuyển động.</span>
        </span>
      </label>
      <label className="col-span-2 flex items-start gap-2 text-[13px] text-fg">
        <input
          type="checkbox"
          checked={settings.autoHotKeys}
          onChange={(e) => updateSettings({ autoHotKeys: e.target.checked })}
          className="mt-0.5 accent-select"
        />
        <span>
          Tự gán phím tắt theo nhãn khi thêm bài vào buổi nhóm
          <span className="block text-2xs text-muted">ĐK → C, Cầu nối → B, Kết → E, Intro → I, Tag → T. Câu (verse) không gán — dùng → hoặc gõ số + Enter.</span>
        </span>
      </label>
      <p className="col-span-2 text-xs text-muted">
        Màn hình khán phòng mở trên màn hình phụ thứ nhất, màn hình sân khấu
        trên màn hình phụ thứ hai (nếu có).
      </p>
    </div>
  );
}
