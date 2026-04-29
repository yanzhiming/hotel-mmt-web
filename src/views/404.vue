<template>
  <div class="page-404">
    <h1>404</h1>
    <p>页面不存在</p>
    <el-button type="primary" @click="$router.push('/')">返回首页</el-button>
  </div>
</template>

<style scoped>
.page-404 {
  height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #909399;
}
.page-404 h1 {
  font-size: 80px;
  color: #dcdfe6;
  margin-bottom: 16px;
}
.page-404 p {
  font-size: 18px;
  margin-bottom: 24px;
}
</style>
