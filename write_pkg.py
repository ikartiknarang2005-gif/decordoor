
html = open('packages.html','w',encoding='utf-8')
html.write(open('packages_template.txt','r',encoding='utf-8').read())
html.close()
print('Done')
