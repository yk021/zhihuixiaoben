const { knowledge } = require("../../utils/mock");
const { ensureLogin, request } = require("../../utils/api");

function normalizeKnowledge(item) {
  return {
    id: item.id,
    category: item.category,
    title: item.title,
    tags: Array.isArray(item.tags_json) ? item.tags_json.join("，") : item.tags_json || item.summary || "",
    updatedAt: String(item.updated_at || item.published_at || "").slice(0, 10)
  };
}

Page({
  data: {
    categories: ["全部", "设备巡检", "工单处理", "教师支持", "报告沉淀", "故障处理"],
    activeCategory: "全部",
    knowledge,
    allKnowledge: knowledge
  },

  async onLoad() {
    try {
      await ensureLogin();
      const data = await request({ url: "/api/knowledge" });
      const allKnowledge = (data.items || []).map(normalizeKnowledge);
      this.setData({ knowledge: allKnowledge, allKnowledge });
    } catch (error) {
      this.setData({ knowledge, allKnowledge: knowledge });
    }
  },

  setCategory(event) {
    const activeCategory = event.currentTarget.dataset.value;
    const next = activeCategory === "全部"
      ? this.data.allKnowledge
      : this.data.allKnowledge.filter((item) => item.category === activeCategory);
    this.setData({ activeCategory, knowledge: next });
  }
});
