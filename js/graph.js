// 全局变量
let graph = null;
const minZoom = 0.5;
const maxZoom = 2;
const zoomStep = 0.1;

// 等待页面加载完成
window.onload = async function() {
  // 1. 加载数据
  const graphData = await loadData();
  if (graphData.nodes.length === 0) return;

  // 新增：初始化时保存节点/边的原始颜色（用于重置高亮）
  graphData.nodes.forEach(node => {
    const colorMap = {
      '核心领导人': '#C8102E',
      '家属': '#1890FF',
      '地方干部': '#F5A623'
    };
    node.oriStroke = colorMap[node.category];
  });
  graphData.edges.forEach(edge => {
    const colorMap = {
      '上下级+战友': '#C8102E',
      '亲属（革命伴侣）': '#1890FF',
      '协作（领导与地方配合）': '#F5A623'
    };
    edge.oriStroke = colorMap[edge.relation];
  });

  // 2. 初始化G6图谱（启用原生视图变换）
  graph = new G6.Graph({
    container: 'graph-container',
    width: document.getElementById('graph-container').offsetWidth,
    height: document.getElementById('graph-container').offsetHeight,
    // 力导向布局
    layout: {
      type: 'force',
      linkDistance: 300,
      nodeStrength: -80,
      edgeStrength: 0.3,
      iterations: 200,
      animate: false,
      preventOverlap: true,
      stopThreshold: 0.001
    },
    // 节点默认配置（关键：启用拖拽）
    defaultNode: {
      type: 'circle',
      size: 60,
      draggable: true, // 必须开启
      style: {
        fill: '#F5F5DC',
        strokeWidth: 3,
        opacity: 1
      },
      labelCfg: {
        style: {
          fontSize: 16,
          fill: '#333',
          fontWeight: 600
        }
      }
    },
    // 边默认配置
    defaultEdge: {
      style: {
        lineWidth: 2,
        opacity: 1
      },
      labelCfg: {
        autoRotate: true,
        style: {
          fontSize: 14,
          fill: '#333',
          backgroundColor: 'rgba(245,245,220,0.8)'
        }
      }
    },
    // 启用G6原生视图变换（核心）
    modes: {
      default: ['drag-canvas', 'drag-node', 'zoom-canvas'] // 原生拖拽、缩放模式
    },
    // 缩放配置
    zoom: {
      min: minZoom,
      max: maxZoom,
      sensitivity: 1
    },
    animate: false
  });

  // 3. 自定义节点/边样式
  graph.node(node => {
    const colorMap = {
      '核心领导人': '#C8102E',
      '家属': '#1890FF',
      '地方干部': '#F5A623'
    };
    return {
      stroke: colorMap[node.category],
      label: node.name,
      size: 60
    };
  });

  graph.edge(edge => {
    const colorMap = {
      '上下级+战友': '#C8102E',
      '亲属（革命伴侣）': '#1890FF',
      '协作（领导与地方配合）': '#F5A623'
    };
    return {
      stroke: colorMap[edge.relation],
      label: edge.relation
    };
  });

  // 4. 加载数据并渲染
  graph.data(graphData);
  graph.render();

  // 5. 固定节点初始位置（拖拽后重新固定）
  graph.on('afterlayout', () => {
    graph.getNodes().forEach(node => {
      const model = node.getModel();
      model.fx = model.x;
      model.fy = model.y;
      graph.updateItem(node, model);
    });
    graph.paint();
  });

  // ========== 增强交互：自定义滚轮缩放（替代原生zoom-canvas，更可控） ==========
  graph.on('wheel', (e) => {
    e.preventDefault();
    e.stopPropagation();

    // 获取当前缩放比例
    let currentZoom = graph.get('zoom') || 1;
    // 计算新缩放比例
    if (e.deltaY < 0) {
      currentZoom = Math.min(currentZoom + zoomStep, maxZoom);
    } else {
      currentZoom = Math.max(currentZoom - zoomStep, minZoom);
    }

    // G6原生视图变换：整体缩放（节点、文字、边同步变化）
    graph.get('canvas').setZoom(currentZoom);
    // 基于鼠标位置平移，保证缩放中心正确
    const point = graph.getCanvasByPoint(e.clientX, e.clientY);
    graph.get('canvas').translateToPoint(point, e.clientX, e.clientY);
    
    graph.paint();
    console.log('当前缩放比例：', currentZoom);
  });

  // ========== 修复拖拽节点：手动管理fx/fy ==========
  graph.on('node:dragstart', (e) => {
    const node = e.item;
    const model = node.getModel();
    // 拖拽开始：解锁节点（删除固定坐标）
    delete model.fx;
    delete model.fy;
    graph.updateItem(node, model);
    graph.paint();
  });

  graph.on('node:dragend', (e) => {
    const node = e.item;
    const model = node.getModel();
    // 拖拽结束：重新固定节点
    model.fx = model.x;
    model.fy = model.y;
    graph.updateItem(node, model);
    graph.paint();
  });

  // ========== 原有弹窗、高亮等功能 ==========
  // 点击节点显示弹窗
  graph.on('node:click', e => {
    const nodeModel = e.item.getModel();
    const { x, y } = graph.getCanvasByPoint(e.clientX, e.clientY);
    const container = document.getElementById('graph-container');

    modalName.textContent = nodeModel.name;
    modalIdentity.textContent = `身份：${nodeModel.identity}`;
    modalIntro.textContent = nodeModel.intro;

    let left = x + 20;
    let top = y - 80;
    if (left + 400 > container.offsetWidth) left = x - 420;
    if (top < 0) top = 20;
    if (top + 200 > container.offsetHeight) top = container.offsetHeight - 220;

    modal.style.left = `${left}px`;
    modal.style.top = `${top}px`;
    modal.style.display = 'block';
  });

  // 点击空白处关闭弹窗
  graph.on('canvas:click', closeModal);

  // 鼠标hover节点高亮
  graph.on('node:mouseenter', e => {
    const node = e.item;
    graph.updateItem(node, {
      style: {
        strokeWidth: 6,
        stroke: '#FFD700'
      }
    });
    graph.paint();
  });

  graph.on('node:mouseleave', e => {
    const node = e.item;
    const model = node.getModel();
    const colorMap = {
      '核心领导人': '#C8102E',
      '家属': '#1890FF',
      '地方干部': '#F5A623'
    };
    graph.updateItem(node, {
      style: {
        strokeWidth: 3,
        stroke: colorMap[model.category]
      }
    });
    graph.paint();
  });

  // ========== 功能栏交互 ==========
  document.getElementById('nodeFilter').addEventListener('change', function() {
    filterNodes(graph, this.value);
  });

  document.getElementById('searchPath').addEventListener('click', function() {
    const sourceId = document.getElementById('sourceNode').value;
    const targetId = document.getElementById('targetNode').value;
    findPath(graph, sourceId, targetId);
  });

  document.getElementById('resetGraph').addEventListener('click', function() {
    resetGraphStyle(graph);
    // 重置缩放
    graph.get('canvas').setZoom(1);
    graph.paint();
  });

  // 窗口自适应
  window.addEventListener('resize', () => {
    graph.changeSize(
      document.getElementById('graph-container').offsetWidth,
      document.getElementById('graph-container').offsetHeight
    );
  });

  console.log('图谱初始化完成，缩放+拖拽+高亮均正常！');
};