// Adds /dumpdata: writes the final recipes, tags and item info (after every mod has changed them)
// to local/autocrafter/ in the game folder. Changes no recipes. Delete this file when done.
const $DumpRecipe = Java.loadClass('net.minecraft.world.item.crafting.Recipe')
const $DumpJsonOps = Java.loadClass('com.mojang.serialization.JsonOps')
const $DumpJsonObject = Java.loadClass('com.google.gson.JsonObject')
const $DumpRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')

ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('dumpdata')
    .requires(src => src.hasPermission(2))
    .executes(ctx => {
      let server = ctx.source.server
      let call = (obj, name) => typeof obj[name] == 'function' ? obj[name]() : obj[name]

      // Recipes
      let ops = server.registryAccess().createSerializationContext($DumpJsonOps.INSTANCE)
      let recipes = new $DumpJsonObject()
      let failed = {}
      let ok = 0, bad = 0
      let it = server.getRecipeManager().getRecipes().iterator()
      while (it.hasNext()) {
        let holder = it.next()
        let id = String(call(holder, 'id'))
        try {
          recipes.add(id, $DumpRecipe.CODEC.encodeStart(ops, call(holder, 'value')).getOrThrow())
          ok++
        } catch (e) {
          failed[id] = String(e).substring(0, 200)
          bad++
        }
      }
      JsonIO.write('local/autocrafter/recipes.json', recipes)
      JsonIO.write('local/autocrafter/failed.json', failed)

      // Tags
      let dumpTags = reg => {
        let out = {}
        reg.getTags().forEach(pair => {
          let ids = []
          pair.getSecond().forEach(h => { ids.push(String(reg.getKey(call(h, 'value')))) })
          out[String(call(pair.getFirst(), 'location'))] = ids
        })
        return out
      }
      JsonIO.write('local/autocrafter/item_tags.json', dumpTags($DumpRegistries.ITEM))
      JsonIO.write('local/autocrafter/fluid_tags.json', dumpTags($DumpRegistries.FLUID))

      // Items: stack size, and what is left after crafting (bucket, bottle...)
      let items = {}
      let iter = $DumpRegistries.ITEM.iterator()
      while (iter.hasNext()) {
        let item = iter.next()
        let info = { stack: item.getDefaultMaxStackSize() }
        let left = item.getCraftingRemainingItem()
        if (left) info.remainder = String($DumpRegistries.ITEM.getKey(left))
        items[String($DumpRegistries.ITEM.getKey(item))] = info
      }
      JsonIO.write('local/autocrafter/items.json', items)

      ctx.source.sendSystemMessage(Text.of(`Dumped ${ok} recipes, ${bad} failed. See local/autocrafter/`))
      return 1
    }))
})
