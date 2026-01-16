// 全局弹窗控制
const modal = document.getElementById('info-modal');
const modalName = document.getElementById('modal-name');
const modalIdentity = document.getElementById('modal-identity');
const modalIntro = document.getElementById('modal-intro');

// 关闭弹窗
function closeModal() {
  modal.style.display = 'none';
}

// 加载JSON数据工具函数
async function loadData() {
  try {
    const response = await fetch('./js/data.json');
    if (!response.ok) throw new Error('数据加载失败');
    return await response.json();
  } catch (error) {
    console.error('数据加载异常：', error);
    alert('人物关系数据加载失败，请检查文件路径！');
    return { nodes: [], edges: [] };
  }
}
// 筛选节点：增强高亮样式（核心修改）
function filterNodes(graph, nodeId) {
  // 先重置所有节点和边的样式
  graph.getNodes().forEach(node => {
    const model = node.getModel();
    graph.updateItem(node, {
      style: {
        stroke: model.oriStroke || model.stroke, // 恢复原始颜色
        strokeWidth: 3, // 恢复默认宽度
        fill: '#F5F5DC', // 恢复默认填充
        shadowColor: 'transparent', // 关闭发光
        shadowBlur: 0
      }
    });
  });

  graph.getEdges().forEach(edge => {
    graph.updateItem(edge, {
      style: {
        stroke: edge.getModel().oriStroke || edge.getModel().stroke,
        lineWidth: 2, // 恢复默认宽度
        opacity: 1
      }
    });
  });

  // 筛选逻辑：高亮目标节点及关联边
  if (nodeId !== 'all') {
    const targetNode = graph.findById(nodeId);
    if (targetNode) {
      // 目标节点：加粗+高亮色+发光（视觉强化）
      graph.updateItem(targetNode, {
        style: {
          stroke: '#FFD700', // 金黄色高亮（对比强烈）
          strokeWidth: 8, // 大幅加粗（默认3px→8px）
          fill: '#FFF8DC', // 浅金色填充
          shadowColor: '#FFD700', // 金色发光
          shadowBlur: 20 // 发光模糊度（醒目）
        }
      });

      // 关联边：加粗+高亮色
      const relatedEdges = graph.getEdges().filter(edge => {
        return edge.getModel().source === nodeId || edge.getModel().target === nodeId;
      });
      relatedEdges.forEach(edge => {
        graph.updateItem(edge, {
          style: {
            stroke: '#FFD700',
            lineWidth: 6, // 大幅加粗（默认2px→6px）
            opacity: 1
          }
        });
      });
    }
  }
}

// 查询路径：增强路径样式（核心修改）
function findPath(graph, sourceId, targetId) {
  // 先重置所有样式
  filterNodes(graph, 'all');

  // 简单路径查找（可根据需要替换为复杂算法）
  const edges = graph.getEdges().map(edge => {
    const model = edge.getModel();
    return {
      source: model.source,
      target: model.target,
      id: edge.getID(),
      model
    };
  });

  // 查找路径（示例：直接关联的边）
  const pathEdges = edges.filter(edge => {
    return (edge.source === sourceId && edge.target === targetId) || 
           (edge.source === targetId && edge.target === sourceId);
  });

  // 高亮路径：节点+边（视觉强化）
  if (pathEdges.length > 0) {
    // 高亮起点和终点
    [sourceId, targetId].forEach(id => {
      const node = graph.findById(id);
      if (node) {
        graph.updateItem(node, {
          style: {
            stroke: '#FF4500', // 橙红色高亮（更醒目）
            strokeWidth: 8,
            fill: '#FFE4B5',
            shadowColor: '#FF4500',
            shadowBlur: 20
          }
        });
      }
    });

    // 高亮路径边
    pathEdges.forEach(edge => {
      graph.updateItem(graph.findById(edge.id), {
        style: {
          stroke: '#FF4500',
          lineWidth: 8, // 极致加粗（默认2px→8px）
          opacity: 1,
          shadowColor: '#FF4500',
          shadowBlur: 10 // 边也加发光
        }
      });
    });
  } else {
    alert(`未找到${graph.findById(sourceId).getModel().name}和${graph.findById(targetId).getModel().name}的直接关系！`);
  }
}

// 重置图谱样式：确保重置所有增强样式（核心修改）
function resetGraphStyle(graph) {
  graph.getNodes().forEach(node => {
    const model = node.getModel();
    graph.updateItem(node, {
      style: {
        stroke: model.oriStroke || model.stroke,
        strokeWidth: 3,
        fill: '#F5F5DC',
        shadowColor: 'transparent',
        shadowBlur: 0
      }
    });
  });

  graph.getEdges().forEach(edge => {
    const model = edge.getModel();
    graph.updateItem(edge, {
      style: {
        stroke: model.oriStroke || model.stroke,
        lineWidth: 2,
        opacity: 1,
        shadowColor: 'transparent',
        shadowBlur: 0
      }
    });
  });
}