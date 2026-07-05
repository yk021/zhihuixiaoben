const { knowledge } = require("../../utils/mock");

Page({
  data: {
    categories: ["全部", "SOP", "FAQ", "故障处理", "平台培训", "数据分析"],
    activeCategory: "全部",
    knowledge
  },

  setCategory(event) {
    const activeCategory = event.currentTarget.dataset.value;
    const next = activeCategory === "全部"
      ? knowledge
      : knowledge.filter((item) => item.category === activeCategory);
    this.setData({ activeCategory, knowledge: next });
  }
});

